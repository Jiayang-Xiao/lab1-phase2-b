import { EditorError } from '../domain/EditorError.js';
import type { SvgDocument } from '../domain/SvgDocument.js';
import type { Command } from './commands/Command.js';
import { EditorSession } from './EditorSession.js';

/** Command + document snapshots: execute on a draft and commit only on success. */
export class History {
  private readonly past: SvgDocument[] = [];
  private readonly future: SvgDocument[] = [];
  private blocked = false;
  constructor(private readonly session: EditorSession) {}

  execute(command: Command): string {
    const before = this.session.document();
    const draft = before.clone();
    const result = command.execute(draft);
    this.past.push(before);
    this.future.length = 0;
    this.session.restore(draft);
    this.blocked = false;
    return result;
  }
  afterDocumentCommand(): void {
    this.past.length = 0;
    this.future.length = 0;
    this.blocked = true;
  }
  undo(): string {
    this.checkAllowed();
    const previous = this.past.pop();
    if (!previous) throw new EditorError('nothing to undo');
    this.future.push(this.session.document());
    this.session.restore(previous);
    return 'undo completed';
  }
  redo(): string {
    this.checkAllowed();
    const next = this.future.pop();
    if (!next) throw new EditorError('nothing to redo');
    this.past.push(this.session.document());
    this.session.restore(next);
    return 'redo completed';
  }
  private checkAllowed(): void {
    this.session.document();
    if (this.blocked) throw new EditorError('undo not allowed after io command');
  }
}
