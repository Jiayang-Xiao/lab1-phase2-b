import type { Plugin,PluginContext,DirectoryReader } from '../../src/public.js';
import { DirCommand } from './DirCommand.js';
export class DirPlugin implements Plugin {
  constructor(private readonly reader?:DirectoryReader) {}
  activate(context:PluginContext):void { context.registerCommand('dir',new DirCommand(this.reader ?? context.directory)); }
}
