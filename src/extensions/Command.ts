import type { ExecutionContext } from './ExecutionContext.js';
export interface Command {
  readonly name: string;
  readonly syntax: string;
  readonly requiresDocument: boolean;
  readonly mode: 'query' | 'edit' | 'document' | 'history';
  execute(args: readonly string[], context: ExecutionContext): string | Promise<string>;
}
