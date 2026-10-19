import type { SvgDocument } from '../../domain/SvgDocument.js';
import type { Command } from './Command.js';
import { CommandArguments } from './CommandArguments.js';

export class DeleteCommand implements Command {
  constructor(private readonly args: CommandArguments) {}
  execute(document: SvgDocument): string {
    this.args.count(1);
    const shape = document.find(this.args.at(0));
    document.delete(shape.id);
    return `${shape.type}#${shape.id} deleted`;
  }
}
