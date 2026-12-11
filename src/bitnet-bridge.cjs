'use strict';
// Explicit Unicode baseline, not a native TritCore/BitNet adapter.
const {spawnSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path');
function runBitNet({root,model,prompt,python='python',tokens=32,threads=2,context=2048,timeout=120000}){
 if(typeof prompt!=='string'||prompt.includes('\0')||prompt.length>32768||![tokens,threads,context,timeout].every(Number.isSafeInteger)||tokens<1||tokens>4096||threads<1||threads>256||context<tokens||context>131072||timeout<1||timeout>600000)throw Error('invalid benchmark arguments');
 const cwd=path.resolve(root),script=path.join(cwd,'run_inference.py'),m=path.resolve(model);if(!fs.statSync(script).isFile()||!fs.statSync(m).isFile())throw Error('local BitNet setup required');
 const start=process.hrtime.bigint(),r=spawnSync(python,[script,'-m',m,'-p',prompt,'-n',String(tokens),'-t',String(threads),'-c',String(context),'-temp','0'],{cwd,encoding:'utf8',timeout,maxBuffer:4*1024*1024,shell:false});
 if(r.error||r.status!==0)throw Error('BitNet failed: '+(r.error?.message||r.stderr||r.status));
 return {backend:'bitnet-unicode-baseline',elapsed_ms:Number(process.hrtime.bigint()-start)/1e6,stdout:r.stdout,stderr:r.stderr};
}
module.exports={runBitNet};
