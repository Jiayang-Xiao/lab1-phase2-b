import type { SvgDocument } from '../../domain/SvgDocument.js';
import type { Command } from './Command.js';
import { CommandArguments } from './CommandArguments.js';

export class ReorderCommand implements Command {
  constructor(private readonly args: CommandArguments, private readonly front: boolean) {}
  execute(document: SvgDocument): string {
    this.args.count(1);
    document.reorder(this.args.at(0), this.front);
    return `${this.args.at(0)} moved to ${this.front ? 'front' : 'back'}`;
  }
}
