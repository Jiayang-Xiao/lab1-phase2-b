import { EditorError } from '../domain/EditorError.js';
import type { SvgDocument } from '../domain/SvgDocument.js';

export class EditorSession {
  private current: SvgDocument | undefined;
  private currentPath: string | undefined;
  get path(): string | undefined { return this.currentPath; }
  document(): SvgDocument {
    if (!this.current) throw new EditorError("no document. use 'init' or 'read' first");
    return this.current;
  }
  replace(document: SvgDocument, path?: string): void { this.current = document; this.currentPath = path; }
  restore(document: SvgDocument): void { this.current = document; }
  savedTo(path: string): void { this.currentPath = path; }
}
