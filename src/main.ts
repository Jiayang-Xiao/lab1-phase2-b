import { resolve } from 'node:path';
import { Repl } from './cli/Repl.js';
import { createHost } from './host/bootstrap.js';
import { PluginLoader } from './host/PluginLoader.js';
const args=process.argv.slice(2);
const report=(message:string):void=>{process.stderr.write(message.replace(/[\r\n]+/g,' ')+'\n');};
if(args.length && !(args.length===2 && args[0]==='--config')) {
  report('error: usage: cli [--config <file>]');process.exitCode=1;
} else {
  const host=args[0]==='--config' ? await createHost({report}) : await createHost({report});
  if(args[0]==='--config') await new PluginLoader(host.registry,report).loadConfig(resolve(args[1]!));
  await new Repl(host.editor).run();
}
