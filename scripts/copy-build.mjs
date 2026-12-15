import {mkdir,readFile,writeFile,copyFile,readdir} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {join} from 'node:path';
async function copyManifests(folder) {
  if(!existsSync(folder)) return;
  for(const entry of await readdir(folder,{withFileTypes:true})) {
    const path=join(folder,entry.name);
    if(entry.isDirectory()) await copyManifests(path);
    else if(entry.name==='package.json') {
      const manifest=JSON.parse(await readFile(path,'utf8'));
      if(typeof manifest.main==='string') manifest.main=manifest.main.replace(/\.ts$/,'.js');
      await mkdir(join('dist',folder),{recursive:true});
      await writeFile(join('dist',path),JSON.stringify(manifest,null,2)+'\n');
    }
  }
}
await copyManifests('plugins');
for(const file of ['plugins.config.json','plugins.disabled.json']) if(existsSync(file)) await copyFile(file,'dist/'+file);
