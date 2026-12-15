import assert from 'node:assert/strict';
import {test} from 'node:test';
import {DirCommand} from './DirCommand.js';
import {DirPlugin} from './index.js';
import type {DirectoryReader,ExecutionContext,PluginContext,Command} from '../../src/public.js';
const context={} as ExecutionContext;
test('isolated dir sorts mixed and hidden entries with a test double',async()=>{
  const reader:DirectoryReader={currentDirectory:()=>'/fixture',list:async()=>[
    {name:'z',kind:'file'},{name:'b',kind:'directory'},{name:'.hidden',kind:'file'},{name:'a',kind:'directory'},
  ]};
  const command=new DirCommand(reader),expected='[DIR]  a\n[DIR]  b\n[FILE]  .hidden\n[FILE]  z';
  assert.equal(await command.execute([],context),expected);
  assert.equal(await command.execute([],context),expected);
});
test('isolated dir handles empty directories, arguments and reader failure',async()=>{
  const reader:DirectoryReader={currentDirectory:()=>'/fixture',list:async()=>[]};
  assert.equal(await new DirCommand(reader).execute([],context),'(empty directory)');
  await assert.rejects(new DirCommand(reader).execute(['x'],context),/does not accept arguments/);
  await assert.rejects(new DirCommand({...reader,list:async()=>{throw new Error('denied');}}).execute([],context),/cannot read directory: \/fixture/);
});
test('isolated plugin activates against only a minimal public context',async()=>{
  const commands=new Map<string,Command>(),unused=()=>{throw new Error('unused extension point');};
  const ctx:PluginContext={
    directory:{currentDirectory:()=>'/fixture',list:async()=>[]},createShape:unused,
    registerCommand:(name,command)=>{commands.set(name,command);},
    registerShape:unused,registerAttribute:unused,registerDecorator:unused,
  };
  new DirPlugin().activate(ctx);
  assert.equal(await commands.get('dir')!.execute([],context),'(empty directory)');
});
