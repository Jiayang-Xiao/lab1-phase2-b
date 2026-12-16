import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { Repl } from './cli/Repl.js';
import { createHost } from './host/bootstrap.js';
import { PluginLoader } from './host/PluginLoader.js';
import { DirPlugin } from '../plugins/command-dir/index.js';
import { NodeDirectoryReader } from './infrastructure/NodeDirectoryReader.js';
const args=process.argv.slice(2);
const report=(message:string):void=>{process.stderr.write(message.replace(/[\r\n]+/g,' ')+'\n');};
if(args.length && !(args.length===2 && args[0]==='--config')) {
  report('error: usage: cli [--config <file>]');process.exitCode=1;
} else {
  const host=await createHost({report});
  if(args.length===0) await host.registry.activate(new DirPlugin(new NodeDirectoryReader()),{
    name:'@svgframe/plugin-command-dir',contributes:{commands:['dir']},
  });
  if (args.length === 0) {
    const { default: stats } = await import('../plugins/command-stats/activate.js');
    await host.registry.activate(stats, createRequire(import.meta.url)('../plugins/command-stats/package.json'));
  }
  if(args[0]==='--config') await new PluginLoader(host.registry,report).loadConfig(resolve(args[1]!));
  await new Repl(host.editor).run();
}
