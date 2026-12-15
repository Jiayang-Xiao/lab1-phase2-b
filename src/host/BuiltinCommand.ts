import type { Command } from '../extensions/Command.js';
import type { ExecutionContext } from '../extensions/ExecutionContext.js';
export class BuiltinCommand implements Command {
  constructor(readonly name:string,readonly syntax:string,readonly mode:Command['mode'],readonly requiresDocument:boolean,
    private readonly run:(args:readonly string[],ctx:ExecutionContext)=>string|Promise<string>) {}
  execute(args:readonly string[],ctx:ExecutionContext):string|Promise<string> { return this.run(args,ctx); }
}
