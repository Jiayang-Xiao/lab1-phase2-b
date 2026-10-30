import type { SvgDocument } from '../../domain/SvgDocument.js';
import type { Command } from './Command.js';
import { CommandArguments } from './CommandArguments.js';

export class MoveCommand implements Command {
  constructor(private readonly args: CommandArguments) {}
  execute(document: SvgDocument): string {
    this.args.count(3);
    const shape = document.find(this.args.at(0));
    const dx = this.args.number(1), dy = this.args.number(2);
    shape.move(dx, dy);
    return shape.movementSummary(dx, dy);
  }
  undoMessage(before: SvgDocument): string {
    return before.find(this.args.at(0)).movementSummary(-this.args.number(1), -this.args.number(2), true);
  }
}
