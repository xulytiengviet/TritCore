'use strict';
const assert=require('node:assert/strict'),{spawnSync}=require('node:child_process'),core=require('../src/core.cjs');
const exe=process.argv[2];if(!exe)throw Error('native executable required');
const codec={VERSION:'5.0.0-audit-safe',fromCqn:x=>({cvss:({má:'ma',mà:'ma',tôi:'toiy'})[x]??x}),inspectWord:c=>({candidates:({ma:['má','mà'],toiy:['tôi']})[c]??[],sources:['fixture']})};
const records=core.encode('má mà tôi',codec).records.filter(r=>r.raw===undefined);
let count=0;const modes=['trit','int4','int8','fp16','fp32'];
for(const r of records)for(const width of [4,26])for(const [id,mode] of modes.entries())for(let seed=0;seed<3;seed++){
 const q=core.quantize(Array.from({length:3*(width+2)},(_,i)=>Math.sin(i*1.3+seed)),mode),expected=core.project(r,codec,[q],width)[0];
 const args=[id,q.scale,Buffer.from(q.bytes).toString('hex'),Buffer.from(r.p).toString('hex'),r.n,r.r??0,width].map(String);
 const result=spawnSync(exe,args,{encoding:'utf8'});assert.equal(result.status,0,result.stderr);const actual=Number(result.stdout.trim());assert.ok(Number.isFinite(actual)&&Math.abs(actual-expected)<=1e-10*Math.max(1,Math.abs(expected)),JSON.stringify({actual,expected,mode}));count++;
}
console.log('Native/JS projection parity:',count);
