import { EditorError } from '../domain/EditorError.js';
import { HistoryEntry } from './HistoryEntry.js';
import type { Command } from './commands/Command.js';
import { EditorSession } from './EditorSession.js';

/** Command + document snapshots: execute on a draft and commit only on success. */
export class History {
  private readonly past: HistoryEntry[] = [];
  private readonly future: HistoryEntry[] = [];
  private blocked = false;
  constructor(private readonly session: EditorSession) {}
  checkpoint() { return {past:[...this.past],future:[...this.future],blocked:this.blocked}; }
  rollback(checkpoint:ReturnType<History['checkpoint']>):void {
    this.past.splice(0,this.past.length,...checkpoint.past);
    this.future.splice(0,this.future.length,...checkpoint.future);
    this.blocked=checkpoint.blocked;
  }

  execute(command: Command): string {
    const before = this.session.document();
    const draft = before.clone();
    const result = command.execute(draft);
    draft.validate();
    const undoFeedback = command.undoMessage(before);
    this.past.push(new HistoryEntry(before, draft, undoFeedback, result));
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
    this.future.push(previous);
    this.session.restore(previous.before);
    return previous.undoFeedback;
  }
  redo(): string {
    this.checkAllowed();
    const next = this.future.pop();
    if (!next) throw new EditorError('nothing to redo');
    this.past.push(next);
    this.session.restore(next.after);
    return next.redoFeedback;
  }
  private checkAllowed(): void {
    this.session.document();
    if (this.blocked) throw new EditorError('undo not allowed after io command');
  }
}
