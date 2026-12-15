import {execFileSync,spawnSync} from 'node:child_process';
import {mkdtemp,mkdir,writeFile,symlink,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname,resolve,sep,basename} from 'node:path';
import {createHash} from 'node:crypto';
const values=process.argv.slice(2),option=(name,fallback)=>{const i=values.indexOf(name);return i<0?fallback:values[i+1];};
const codeRef=option('--code','46191ba'),configRef=option('--config','fbb97f0');
const git=(...args)=>execFileSync('git',['-c','safe.directory='+process.cwd(),...args],{encoding:'utf8'});
const temp=await mkdtemp(join(tmpdir(),'svg-verify-'));
try {
  async function checkout(ref,name) {
    const root=join(temp,name);await mkdir(root);
    const files=git('ls-tree','-r','--name-only',ref).trim().split('\n').filter(path=>/^(src|plugins)\//.test(path)||['package.json','plugins.config.json'].includes(path));
    for(const path of files) {await mkdir(dirname(join(root,path)),{recursive:true});await writeFile(join(root,path),git('show',ref+':'+path));}
    await symlink(resolve('node_modules'),join(root,'node_modules'),'junction');return root;
  }
  const code=await checkout(codeRef,'code'),config=await checkout(configRef,'config'),cwd=join(temp,'fixed');
  await mkdir(cwd);await mkdir(join(cwd,'folder'));await writeFile(join(cwd,'.hidden'),'x');await writeFile(join(cwd,'file.txt'),'x');
  const input='dir\nhelp\ninit\ncreate rect r 1 2 3 4\nundo\ndir\nredo\nshow r\n';
  const run=(root,args)=>{
    const result=spawnSync(process.execPath,['--import',import.meta.resolve('tsx'),join(root,'src/main.ts'),...args],{cwd,input,timeout:20000});
    if(result.error || result.status!==0) throw new Error(result.error?.message ?? result.stderr.toString());return result;
  };
  const a=run(code,[]),b=run(config,['--config',join(config,'plugins.config.json')]);
  if(!a.stdout.equals(b.stdout)||!a.stderr.equals(b.stderr)) throw new Error('assembly outputs differ');
  const record={code:git('rev-parse',codeRef).trim(),config:git('rev-parse',configRef).trim(),stdoutSha256:createHash('sha256').update(a.stdout).digest('hex'),stderrSha256:createHash('sha256').update(a.stderr).digest('hex'),identical:true,fixture:['folder/','.hidden','file.txt'],input};
  await mkdir('docs/evidence',{recursive:true});
  await writeFile('docs/evidence/assemblies.json',JSON.stringify(record,null,2)+'\n');
  await writeFile('docs/evidence/assembly.stdout.txt',a.stdout);
  await writeFile('docs/evidence/assembly.stderr.txt',a.stderr);
  console.log(JSON.stringify(record,null,2));
} finally {
  if(!resolve(temp).startsWith(resolve(tmpdir())+sep)||!basename(temp).startsWith('svg-verify-')) throw new Error('Unsafe cleanup path');
  await rm(temp,{recursive:true,force:true});
}
