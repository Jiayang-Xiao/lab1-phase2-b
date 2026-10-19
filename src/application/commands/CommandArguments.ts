import { EditorError } from '../../domain/EditorError.js';

export class CommandArguments {
  constructor(private readonly values: readonly string[]) {}
  count(min: number, max = min): void {
    if (this.values.length < min || this.values.length > max) throw new EditorError('invalid command arguments; use help');
  }
  at(index: number): string {
    const value = this.values[index];
    if (value === undefined) throw new EditorError('missing command argument; use help');
    return value;
  }
  number(index: number): number { return EditorError.number(this.at(index), this.at(index)); }
  rest(index: number): readonly string[] { return this.values.slice(index); }
}
