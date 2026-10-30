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
  undoMessage(before: SvgDocument): string {
    const shape = before.find(this.args.at(0));
    const attr = this.args.at(1);
    const value = attr === 'text' ? shape.textContent : shape.getAttributes()[attr];
    return `${shape.type}#${shape.id} updated: ${attr}=${value === undefined ? '(unset)' : JSON.stringify(value)}`;
  }
}
