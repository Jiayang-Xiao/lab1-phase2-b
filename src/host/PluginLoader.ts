import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname,resolve,join } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { ExtensionRegistry } from '../extensions/ExtensionRegistry.js';
import type { Plugin,PluginManifest } from '../extensions/Plugin.js';

export class PluginLoader {
  constructor(private readonly registry:ExtensionRegistry,private readonly report:(message:string)=>void) {}
  async loadConfig(configPath:string):Promise<void> {
    let entries:Array<{module:string;enabled?:boolean;options?:unknown}>;
    try {
      const config=JSON.parse(await readFile(configPath,'utf8')) as Record<string,unknown>;
      if(!config || !Array.isArray(config.plugins)) throw new Error();
      entries=config.plugins;
      if(!entries.every(item=>item && typeof item.module==='string' && item.module.length>0 &&
        (item.enabled===undefined || typeof item.enabled==='boolean'))) throw new Error();
    } catch { this.report('error: invalid plugin config');return; }
    for(const entry of entries) if(entry.enabled!==false) await this.loadModule(entry.module,configPath,entry.options);
  }
  async loadModule(module:string,configPath:string,options?:unknown):Promise<void> {
    let filename:string;
    try { filename=createRequire(pathToFileURL(resolve(configPath))).resolve(module); }
    catch { this.report(`error: plugin not found: ${module}`);return; }
    let name=module;
    try {
      let folder=dirname(filename),manifest:PluginManifest|undefined;
      while(true) {
        try { manifest=JSON.parse(await readFile(join(folder,'package.json'),'utf8')) as PluginManifest;break; }
        catch(error) { if((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
        const parent=dirname(folder);if(parent===folder) break;folder=parent;
      }
      if(!manifest || typeof manifest.name!=='string') throw new Error('plugin package.json is missing a name');
      name=manifest.name;
      const loaded=await import(pathToFileURL(filename).href) as {default?:Plugin};
      if(loaded.default===undefined) { this.report(`error: plugin has no default export: ${module}`);return; }
      await this.registry.activate(loaded.default,manifest,options);
    } catch(error) {
      this.report(`error: plugin failed to activate: ${name} (${error instanceof Error ? error.message : String(error)})`.replace(/[\r\n]+/g,' '));
    }
  }
}
