import { readdir } from 'node:fs/promises';
import type { DirectoryReader,DirectoryEntry } from '../extensions/DirectoryReader.js';
export class NodeDirectoryReader implements DirectoryReader {
  constructor(private readonly cwd:()=>string = ()=>process.cwd()) {}
  currentDirectory():string { return this.cwd(); }
  async list(path:string):Promise<readonly DirectoryEntry[]> {
    return (await readdir(path,{withFileTypes:true})).map(entry=>({
      name:entry.name,kind:entry.isDirectory()?'directory':entry.isFile()?'file':entry.isSymbolicLink()?'link':'other',
    }));
  }
}
