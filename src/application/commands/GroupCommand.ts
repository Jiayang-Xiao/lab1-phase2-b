import type { SvgDocument } from '../../domain/SvgDocument.js';
import type { Command } from './Command.js';
import { CommandArguments } from './CommandArguments.js';
import type { ShapeFactory } from '../ShapeFactory.js';

export class GroupCommand implements Command {
  constructor(private readonly args: CommandArguments,private readonly factory?:ShapeFactory) {}
  undoMessage(): string { return `g#${this.args.at(0)} removed; previous parents and order restored`; }
  execute(document: SvgDocument): string {
    this.args.count(2, Infinity);
    const id = this.args.at(0), ids = this.args.rest(1);
    document.group(id, ids,this.factory?.create('g',id,[]));
    return `g#${id} created with ${ids.length} children`;
  }
}
