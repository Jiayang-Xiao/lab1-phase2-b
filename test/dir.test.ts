import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve,sep,basename} from 'node:path';
import {DirCommand} from '../plugins/command-dir/DirCommand.js';
import {DirPlugin} from '../plugins/command-dir/index.js';
import {NodeDirectoryReader} from '../src/infrastructure/NodeDirectoryReader.js';
import {createHost} from '../src/host/bootstrap.js';
import type {DirectoryReader,ExecutionContext} from '../src/public.js';
import {Tokenizer} from '../src/cli/Tokenizer.js';

const manifest={name:'dir',contributes:{commands:['dir']}};
test('directory command is independently testable: grouping, hidden items, stable sorting, empty and failure',async()=>{
  const reader:DirectoryReader={currentDirectory:()=>'/fixed',list:async()=>[
    {name:'z',kind:'file'},{name:'b',kind:'directory'},{name:'.hidden',kind:'file'},
    {name:'a',kind:'directory'},{name:'.',kind:'directory'},{name:'..',kind:'directory'},
    {name:'link',kind:'link'},{name:'pipe',kind:'other'},
  ]};
  const command=new DirCommand(reader),context={} as ExecutionContext;
  const expected='[DIR]  a\n[DIR]  b\n[FILE]  .hidden\n[FILE]  z\n[LINK]  link\n[OTHER]  pipe';
  assert.equal(await command.execute([],context),expected);
  assert.equal(await command.execute([],context),expected);
  await assert.rejects(command.execute(['bad'],context),/does not accept arguments/);
  assert.equal(await new DirCommand({...reader,list:async()=>[]}).execute([],context),'(empty directory)');
  await assert.rejects(new DirCommand({...reader,list:async()=>{throw new Error('denied');}}).execute([],context),/^EditorError: cannot read directory: \/fixed$/);
});
test('real filesystem adapter, no SVG document, independent enable/disable and unchanged undo/redo on success or failure',async()=>{
  const directory=await mkdtemp(join(tmpdir(),'svg-dir-'));
  try {
    await mkdir(join(directory,'b'));await mkdir(join(directory,'a'));
    await writeFile(join(directory,'z.txt'),'z');await writeFile(join(directory,'.hidden'),'hidden');
    const adapter=new NodeDirectoryReader(()=>directory),host=await createHost({directory:adapter});
    await assert.rejects(host.editor.execute(['dir']),/unknown command: dir/);
    assert.doesNotMatch(await host.editor.execute(['help']),/^dir$/m);
    await host.registry.activate(new DirPlugin(),manifest);
    const expected='[DIR]  a\n[DIR]  b\n[FILE]  .hidden\n[FILE]  z.txt';
    assert.equal(await host.editor.execute(['dir']),expected);
    const run=(s:string)=>host.editor.execute(new Tokenizer().parse(s));
    await run('init');await run('create circle c 1 2 3');await run('move c 1 0');await run('undo');
    const before=await run('tree');assert.equal(await run('dir'),expected);assert.equal(await run('tree'),before);
    await run('redo');assert.match(await run('show c'),/cx=2/);
    await run('undo');
    const original=adapter.list.bind(adapter);
    adapter.list=async()=>{throw new Error('denied');};
    await assert.rejects(run('dir'),/cannot read directory/);
    assert.equal(await run('tree'),before);await run('redo');
    adapter.list=original;
    assert.equal(adapter.currentDirectory(),directory);
    const svg=join(directory,'doc.svg');await run(`save "${svg}"`);await run(`read "${svg}"`);
    assert.equal(adapter.currentDirectory(),directory);
  } finally {
    assert.ok(resolve(directory).startsWith(resolve(tmpdir())+sep) && basename(directory).startsWith('svg-dir-'));
    await rm(directory,{recursive:true,force:true});
  }
});
