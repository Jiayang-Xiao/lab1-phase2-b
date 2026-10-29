import { createInterface } from 'node:readline';
import { stdin, stdout, stderr } from 'node:process';
import { EditorError } from '../domain/EditorError.js';
import { Editor } from '../application/Editor.js';
import { Tokenizer } from './Tokenizer.js';

export class Repl {
  private readonly tokenizer = new Tokenizer();
  constructor(private readonly editor: Editor) {}
  async run(): Promise<void> {
    const interactive = Boolean(stdin.isTTY);
    const input = createInterface({ input: stdin, crlfDelay: Infinity });
    if (interactive) {
      stdout.write("svg-editor 0.1 — type 'help' for commands; Ctrl+C / Ctrl+D to exit\n");
      stdout.write('当前未加载文档。新建画布：init 800 600；编辑已有文件：read preview.svg\n');
      stdout.write('svg> ');
    }
    for await (const line of input) {
      try {
        const result = await this.editor.execute(this.tokenizer.parse(line));
        if (result) stdout.write(result + '\n');
      } catch (error) {
        const message = error instanceof EditorError ? error.message : 'unexpected internal error';
        stderr.write('error: ' + message.replace(/[\r\n]+/g, ' ') + '\n');
      }
      if (interactive) stdout.write('svg> ');
    }
  }
}
