import type { SvgDocument } from '../domain/SvgDocument.js';

/** Immutable operation metadata travels with both document snapshots. */
export class HistoryEntry {
  constructor(
    readonly before: SvgDocument,
    readonly after: SvgDocument,
    readonly undoFeedback: string,
    readonly redoFeedback: string,
  ) {}
}
