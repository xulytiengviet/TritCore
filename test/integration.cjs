'use strict';
const assert=require('node:assert/strict'),api=require('../src/core.cjs'),{loadConverter}=require('../src/converter.cjs');
const [file,sha]=process.argv.slice(2);
if(!file||!sha)throw Error('node test/integration.cjs <authorized converter.cjs> <sha256>');
const codec=loadConverter(file,sha);
const examples=['tôi yêu tiếng Việt','sẽ hề mồ mộ võ','Tiếng Việt, 2026! 😀','a\u0301\r\n','tôi yêu việt'];
let encoded=0;
for(const s of examples){const p=api.encode(s,codec);assert.equal(api.restore(p,codec),s);for(const r of p.records){if(r.raw!==undefined)continue;encoded++;const x=[...api.features(r,codec)];for(const mode of ['trit','int4','int8','fp16','fp32']){const q=api.quantize(x,mode);assert.equal(api.project(r,codec,[q])[0],api.dot(q,x));}}}
assert.ok(encoded>0,'no actual encoded records');console.log({examples:examples.length,encoded});
