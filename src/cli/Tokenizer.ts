import { EditorError } from '../domain/EditorError.js';

export class Tokenizer {
  parse(line: string): string[] {
    if (!line.trim() || line.trimStart().startsWith('#')) return [];
    const tokens: string[] = [];
    let token = '', quoted = false, active = false;
    for (let index = 0; index < line.length; index++) {
      const char = line[index]!;
      if (char === '\\' && quoted && ['"', '\\'].includes(line[index + 1] ?? '')) {
        token += line[++index]!;
        active = true;
      } else if (char === '"') {
        quoted = !quoted;
        active = true;
      } else if (/\s/.test(char) && !quoted) {
        if (active) tokens.push(token);
        token = '';
        active = false;
      } else {
        token += char;
        active = true;
      }
    }
    if (quoted) throw new EditorError('unterminated quoted string');
    if (active) tokens.push(token);
    return tokens;
  }
}
