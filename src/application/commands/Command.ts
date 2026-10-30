import type { SvgDocument } from '../../domain/SvgDocument.js';

export interface Command {
  execute(document: SvgDocument): string;
  undoMessage(before: SvgDocument): string;
}
