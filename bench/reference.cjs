'use strict';
const {performance}=require('node:perf_hooks'),{quantize,dot}=require('../src/core.cjs');
const n=8192,iters=100,w=Array.from({length:n},(_,i)=>Math.sin(i*0.13)),x=Array.from({length:n},(_,i)=>i%3-1);
const base=dot(quantize(w,'fp32'),x),rows=[];
for(const mode of ['trit','int4','int8','fp16','fp32']){const q=quantize(w,mode);for(let i=0;i<10;i++)dot(q,x);const start=performance.now();let y;for(let i=0;i<iters;i++)y=dot(q,x);rows.push({mode,payload_bytes:q.bytes.length,scale:q.scale,mean_ms:(performance.now()-start)/iters,absolute_error_vs_fp32:Math.abs(y-base)});}
console.log(JSON.stringify({note:'Synthetic JS scalar benchmark; not BitNet or language quality',node:process.version,n,iters,rows},null,2));
