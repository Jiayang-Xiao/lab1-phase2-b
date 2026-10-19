import { readFile, writeFile, rename, unlink } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { EditorError } from '../domain/EditorError.js';
import type { SvgDocument } from '../domain/SvgDocument.js';
import type { DocumentStore } from '../application/ports/DocumentStore.js';
import { SvgCodec } from './SvgCodec.js';

export class FileDocumentStore implements DocumentStore {
  constructor(private readonly codec: SvgCodec) {}
  async read(path: string): Promise<{ document: SvgDocument; warnings: string[] }> {
    let source: string;
    try { source = await readFile(path, 'utf8'); }
    catch { throw new EditorError(`cannot read file: ${path}`); }
    return this.codec.decode(source);
  }
  async write(path: string, document: SvgDocument): Promise<void> {
    const temporaryPath = `${path}.${randomUUID()}.tmp`;
    try {
      await writeFile(temporaryPath, this.codec.encode(document), { encoding: 'utf8', flag: 'wx' });
      await rename(temporaryPath, path);
    } catch {
      await unlink(temporaryPath).catch(() => undefined);
      throw new EditorError(`cannot write file: ${path}`);
    }
  }
}
