import type { Shape } from '../domain/shapes/Shape.js';
import type { SvgDocument } from '../domain/SvgDocument.js';
export interface EditorEvent {
  readonly kind: 'init' | 'read' | 'save' | 'edit' | 'undo' | 'redo' | 'canvas';
  readonly document: SvgDocument;
  readonly savedDocument?: SvgDocument;
}
/** One private snapshot per decorator per rendering. Treat both documents as read-only. */
export interface TreeContext {
  readonly document: SvgDocument;
  readonly savedDocument?: SvgDocument;
}
export interface TreeDecorator {
  decorate(shape: Shape | undefined, context: TreeContext): string;
  onEvent?(event: EditorEvent): void;
}
