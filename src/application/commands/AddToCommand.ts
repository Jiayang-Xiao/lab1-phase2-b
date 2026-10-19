import type { SvgDocument } from '../../domain/SvgDocument.js';
import type { Command } from './Command.js';
import { CommandArguments } from './CommandArguments.js';

export class AddToCommand implements Command {
  constructor(private readonly args: CommandArguments) {}
  execute(document: SvgDocument): string {
    this.args.count(2);
    document.addTo(this.args.at(0), this.args.at(1));
    return `${this.args.at(1)} moved into g#${this.args.at(0)}`;
  }
}
