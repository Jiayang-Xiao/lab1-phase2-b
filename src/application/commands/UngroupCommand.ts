import type { SvgDocument } from '../../domain/SvgDocument.js';
import type { Command } from './Command.js';
import { CommandArguments } from './CommandArguments.js';

export class UngroupCommand implements Command {
  constructor(private readonly args: CommandArguments) {}
  execute(document: SvgDocument): string {
    this.args.count(1);
    document.ungroup(this.args.at(0));
    return `g#${this.args.at(0)} ungrouped`;
  }
}
