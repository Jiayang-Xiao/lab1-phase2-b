import type { Command,ExecutionContext,DirectoryReader } from '../../src/public.js';
import { EditorError } from '../../src/public.js';
export class DirCommand implements Command {
  readonly name='dir';
  readonly syntax='dir';
  readonly mode='query' as const;
  readonly requiresDocument=false;
  constructor(private readonly reader:DirectoryReader) {}
  async execute(args:readonly string[],_context:ExecutionContext):Promise<string> {
    if(args.length) throw new EditorError('dir does not accept arguments');
    const path=this.reader.currentDirectory();
    let entries:Awaited<ReturnType<DirectoryReader['list']>>;
    try { entries=await this.reader.list(path); }
    catch { throw new EditorError(`cannot read directory: ${path}`); }
    const rank={directory:0,file:1,link:2,other:3},labels={directory:'DIR',file:'FILE',link:'LINK',other:'OTHER'};
    const sorted=[...entries].filter(entry=>entry.name!=='.' && entry.name!=='..').sort((a,b)=>
      rank[a.kind]-rank[b.kind] || (a.name<b.name?-1:a.name>b.name?1:0));
    return sorted.length ? sorted.map(entry=>`[${labels[entry.kind]}]  ${entry.name}`).join('\n'):'(empty directory)';
  }
}
