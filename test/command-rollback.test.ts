import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHost } from '../src/host/bootstrap.js';
import { SvgDocument } from '../src/public.js';
import type { EditorEvent, ExecutionContext } from '../src/public.js';

async function fixture() {
  const written: string[] = [];
  const events: EditorEvent[] = [];
  const host = await createHost({ store: {
    async read() { return { document: new SvgDocument(11, 12), warnings: [] }; },
    async write(path) {
      if (path === 'unwritable') throw new Error('disk error');
      written.push(path);
    },
  } });
  const actions: Record<string, (c: ExecutionContext) => unknown> = {
    'bad-init': c => c.init(['123', '456']),
    'bad-size': c => c.canvas(['22', '33']),
    'bad-read': c => c.read(['other.svg']),
    'bad-save': c => c.save(['other.svg']),
    'bad-undo': c => c.undo(),
    'bad-redo': c => c.redo(),
  };
  assert.ok(await host.registry.activate({
    activate(context) {
      context.registerDecorator('events', { decorate: () => '', onEvent: event => events.push(event) });
      for (const [name, action] of Object.entries(actions)) context.registerCommand(name, {
        name, syntax: name, requiresDocument: false, mode: ['bad-undo', 'bad-redo'].includes(name) ? 'history' : 'document',
        async execute(_, ctx) { await action(ctx); throw new Error('after ' + name); },
      });
    },
  }, { name: 'faults', contributes: { commands: Object.keys(actions), decorators: ['events'] } }));
  return { run: (...tokens: string[]) => host.editor.execute(tokens), written, events };
}

test('a failed document command restores even an empty session and an unset save path', async () => {
  const { run, written, events } = await fixture();
  await assert.rejects(run('bad-init'), /after bad-init/);
  await assert.rejects(run('canvas'), /no document/);
  assert.equal(events.length, 0);
  await run('init');
  await assert.rejects(run('bad-save'), /after bad-save/);
  await assert.rejects(run('save'), /no file path/);
  await assert.rejects(run('undo'), /undo not allowed/);
  assert.deepEqual(written, []);
  assert.equal(events.length, 1);
});

test('a staged save leaves real files untouched on failure and commits the selected version on success', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'staged-svg-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const file = join(dir, 'target.svg'), second = join(dir, 'second.svg');
  await writeFile(file, 'existing');
  const { registry, editor } = await createHost();
  assert.ok(await registry.activate({
    activate(context) {
      context.registerCommand('stage', {
        name: 'stage', syntax: 'stage', mode: 'document', requiresDocument: true,
        async execute([action], ctx) {
          await ctx.save([file]);
          if (action === 'throw') throw new Error('late failure');
          if (action === 'two') return ctx.save([second]);
          ctx.canvas(['23', '45']);
          await ctx.read([file]);
          return ctx.canvas([]);
        },
      });
    },
  }, { name: 'staging', contributes: { commands: ['stage'] } }));
  await editor.execute(['init', '100', '200']);
  await assert.rejects(editor.execute(['stage', 'throw']), /late failure/);
  await assert.rejects(editor.execute(['stage', 'two']), /one destination/);
  assert.equal(await readFile(file, 'utf8'), 'existing');
  await assert.rejects(readFile(second, 'utf8'), { code: 'ENOENT' });
  assert.equal(await editor.execute(['stage', 'commit']), 'canvas 100x200');
  assert.match(await readFile(file, 'utf8'), /width="100" height="200"/);
});

test('failed document and history commands preserve canvas, history, save point, path and events', async () => {
  const { run, written, events } = await fixture();
  await run('init');
  await run('create', 'text', 't', '1', '2', 'original');
  await run('save', 'original.svg');
  await run('set', 't', 'text', 'first');
  await run('set', 't', 'text', 'second');
  await run('undo');
  const tree = await run('tree'), count = events.length;
  for (const command of ['bad-size', 'bad-read', 'bad-init', 'bad-save', 'bad-undo', 'bad-redo']) {
    await assert.rejects(run(command), new RegExp('after ' + command));
    assert.equal(await run('tree'), tree);
    assert.equal(events.length, count);
  }
  await assert.rejects(run('save', 'unwritable'), /disk error/);
  assert.equal(events.length, count);
  assert.deepEqual(written, ['original.svg']);
  await run('redo');
  assert.match(await run('tree'), /second/);
  assert.equal(events.at(-1)?.savedDocument?.find('t').textContent, 'original');
  await run('undo');
  await run('undo');
  assert.match(await run('tree'), /original/);
  await run('save');
  assert.deepEqual(written, ['original.svg', 'original.svg']);
});
