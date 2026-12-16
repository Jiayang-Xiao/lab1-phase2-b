import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createHost,createFactory} from '../src/host/bootstrap.js';
import {SvgCodec} from '../src/infrastructure/SvgCodec.js';
import {Tokenizer} from '../src/cli/Tokenizer.js';
import type {ShapeProvider,PluginContext} from '../src/public.js';
import {ProbeGroup} from './fixtures/ProbeGroup.js';

test('composite test provider uses only public contracts: create/read/serialize/clone/guards and whole-subtree IDs',async()=>{
  const host=await createHost(),run=(s:string)=>host.editor.execute(new Tokenizer().parse(s));
  const plugin=new class {
    activate(context:PluginContext):void {
      const provider:ShapeProvider={
        type:'probe',
        create:(id,args)=>{
          assert.equal(args.length,0);
          const group=new ProbeGroup(id);
          group.append(context.createShape('rect',id+'-part',['1','2','3','4']));
          return group;
        },
        read:(record,children)=>{const group=new ProbeGroup(record.id);children.forEach(child=>group.append(child));group.validate();return group;},
      };
      context.registerShape('probe',provider);
    }
  };
  await host.registry.activate(plugin,{name:'probe-test',contributes:{shapes:['probe']}});
  await run('init');await run('create g scene');await run('create rect p-part 0 0 1 1');
  const before=await run('tree');
  await assert.rejects(run('create probe p in scene'),/id already exists: p-part/);assert.equal(await run('tree'),before);
  await run('delete p-part');
  assert.equal(await run('create probe p in scene'),'probe created inside scene');
  assert.equal(await run('set p stroke red'),'changed probe stroke to red');
  assert.equal(await run('undo'),'restored probe stroke to none');
  const initial=await run('tree');
  await run('move p 10 0');await run('undo');assert.equal(await run('tree'),initial);
  await run('redo');const moved=await run('tree');
  await assert.rejects(run('delete p-part'),/required child/);
  await assert.rejects(run('addto scene p-part'),/required child/);
  await assert.rejects(run('ungroup p'),/cannot ungroup composite/);assert.equal(await run('tree'),moved);
  const codec=new SvgCodec(host.factory),xml=codec.encode(host.editor.document());
  assert.match(xml,/data-kind="probe"/);
  const loaded=codec.decode(xml).document;assert.equal(loaded.find('p').kind,'probe');
  const fallback=new SvgCodec(await createFactory()).decode(xml).document;
  assert.equal(fallback.find('p').kind,'g');assert.ok(fallback.find('p-part'));
  assert.throws(()=>codec.decode('<svg><g id="p" data-kind="probe"/></svg>'),/incomplete probe/);
  assert.throws(()=>codec.decode('<svg><g id="p" data-kind="probe"><rect id="p-part"/><rect id="p-part"/></g></svg>'),/id already exists/);
});

test('a provider returning the wrong kind cannot replace a tree or discard redo', async () => {
  const { registry, factory, editor } = await createHost();
  const wrong = (id: string) => {
    const group = new ProbeGroup(id);
    group.append(factory.create('rect', id + '-part', ['1', '2', '3', '4']));
    return group;
  };
  assert.ok(await registry.activate({ activate(c) {
    c.registerShape('wrong', { type: 'wrong', create: wrong, read: record => wrong(record.id) });
  } }, { name: 'bad-identity', contributes: { shapes: ['wrong'] } }));
  await editor.execute(['init']);
  await editor.execute(['create', 'g', 'kept']);
  await editor.execute(['create', 'g', 'later']);
  await editor.execute(['undo']);
  const before = await editor.execute(['tree']);
  await assert.rejects(editor.execute(['create', 'wrong', 'bad']), /changed the requested kind/);
  assert.equal(await editor.execute(['tree']), before);
  await editor.execute(['redo']);
  assert.match(await editor.execute(['tree']), /g#later/);
});

test('SVG diagnostics distinguish a wrong tag from a wrong semantic kind', async () => {
  const { registry, factory } = await createHost();
  assert.ok(await registry.activate({ activate(c) {
    c.registerShape('wrong', {
      type: 'wrong', create: id => new ProbeGroup(id), read: record => new ProbeGroup(record.id),
    });
  } }, { name: 'read-identity', contributes: { shapes: ['wrong'] } }));
  const codec = new SvgCodec(factory);
  assert.throws(() => codec.decode('<svg><g data-kind="wrong"/></svg>'),
    /incompatible shape kind: expected wrong, got probe/);
  assert.throws(() => codec.decode('<svg><circle data-kind="wrong"/></svg>'),
    /incompatible SVG tag for wrong: expected <circle>, got <g>/);
});
