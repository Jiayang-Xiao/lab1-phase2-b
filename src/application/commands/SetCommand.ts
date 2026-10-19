import type { SvgDocument } from '../../domain/SvgDocument.js';
import type { Command } from './Command.js';
import { CommandArguments } from './CommandArguments.js';

export class SetCommand implements Command {
  constructor(private readonly args: CommandArguments) {}
  execute(document: SvgDocument): string {
    this.args.count(3);
    const shape = document.find(this.args.at(0));
    shape.set(this.args.at(1), this.args.at(2));
    return `${shape.type}#${shape.id} updated: ${this.args.at(1)}=${JSON.stringify(this.args.at(2))}`;
  }
}
