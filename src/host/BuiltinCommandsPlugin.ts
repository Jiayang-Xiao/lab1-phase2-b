import type { Plugin,PluginContext } from '../extensions/Plugin.js';
import { BuiltinCommand } from './BuiltinCommand.js';
import { CommandArguments } from '../application/commands/CommandArguments.js';
import { CreateCommand } from '../application/commands/CreateCommand.js';
import { DeleteCommand } from '../application/commands/DeleteCommand.js';
import { MoveCommand } from '../application/commands/MoveCommand.js';
import { ScaleCommand } from '../application/commands/ScaleCommand.js';
import { SetCommand } from '../application/commands/SetCommand.js';
import { GroupCommand } from '../application/commands/GroupCommand.js';
import { UngroupCommand } from '../application/commands/UngroupCommand.js';
import { AddToCommand } from '../application/commands/AddToCommand.js';
import { ReorderCommand } from '../application/commands/ReorderCommand.js';
import { ShapeFactory } from '../application/ShapeFactory.js';
import { ExtensionRegistry } from '../extensions/ExtensionRegistry.js';
import type { ExecutionContext } from '../extensions/ExecutionContext.js';
export class BuiltinCommandsPlugin implements Plugin {
  constructor(private readonly factory:ShapeFactory,private readonly registry:ExtensionRegistry) {}
  activate(context:PluginContext):void {
    const register=(command:BuiltinCommand)=>context.registerCommand(command.name,command);
    const doc=(name:string,syntax:string,run:(args:readonly string[],ctx:ExecutionContext)=>string|Promise<string>,required=true)=>
      register(new BuiltinCommand(name,syntax,'document',required,run));
    doc('init','init [w] [h]',(a,c)=>c.init(a),false);
    doc('read','read <file.svg>',(a,c)=>c.read(a),false);
    doc('save','save [file.svg]',(a,c)=>c.save(a));
    doc('canvas','canvas [w] [h]',(a,c)=>c.canvas(a));
    register(new BuiltinCommand('create',[
      'create rect <id> <x> <y> <w> <h> [fill] [in <gid>]',
      'create circle <id> <cx> <cy> <r> [fill] [in <gid>]',
      'create ellipse <id> <cx> <cy> <rx> <ry> [fill] [in <gid>]',
      'create line <id> <x1> <y1> <x2> <y2> [stroke] [in <gid>]',
      'create text <id> <x> <y> "content" [in <gid>]','create g <id> [in <gid>]',
    ].join('\n'),'edit',true,(a,c)=>c.edit(new CreateCommand(new CommandArguments(a),this.factory))));
    const edits:Array<[string,string,new(args:CommandArguments)=>import('../application/commands/Command.js').Command]>=[
      ['delete','delete <id>',DeleteCommand],['move','move <id> <dx> <dy>',MoveCommand],['scale','scale <id> <factor>',ScaleCommand],
    ];
    for(const [name,syntax,Constructor] of edits) register(new BuiltinCommand(name,syntax,'edit',true,(a,c)=>c.edit(new Constructor(new CommandArguments(a)))));
    register(new BuiltinCommand('set','set <id> <attr> <value>','edit',true,(a,c)=>c.edit(new SetCommand(new CommandArguments(a),
      (d,id,attr,value)=>this.registry.applyAttribute(d,id,attr,value),(d,id,attr)=>this.registry.attributeValue(d,id,attr)))));
    register(new BuiltinCommand('group','group <newGid> <id1> <id2>…','edit',true,(a,c)=>c.edit(new GroupCommand(new CommandArguments(a),this.factory))));
    for(const [name,syntax,Constructor] of [
      ['ungroup','ungroup <gid>',UngroupCommand],['addto','addto <gid> <id>',AddToCommand],
    ] as const) register(new BuiltinCommand(name,syntax,'edit',true,(a,c)=>c.edit(new Constructor(new CommandArguments(a)))));
    for(const [name,front] of [['front',true],['back',false]] as const) register(new BuiltinCommand(name,`${name} <id>`,'edit',true,(a,c)=>c.edit(new ReorderCommand(new CommandArguments(a),front))));
    register(new BuiltinCommand('tree','tree [id]','query',true,(a,c)=>{new CommandArguments(a).count(0,1);return c.tree(a[0]);}));
    register(new BuiltinCommand('show','show <id>','query',true,(a,c)=>{const args=new CommandArguments(a);args.count(1);return c.show(args.at(0));}));
    register(new BuiltinCommand('help','help','query',false,(a,c)=>{new CommandArguments(a).count(0);return c.help();}));
    register(new BuiltinCommand('undo','undo','history',true,(a,c)=>{new CommandArguments(a).count(0);return c.undo();}));
    register(new BuiltinCommand('redo','redo','history',true,(a,c)=>{new CommandArguments(a).count(0);return c.redo();}));
  }
}
