'use strict';
const assert=require('node:assert/strict'),core=require('../src/core.cjs'),wire=require('../src/wire.cjs'),rows=require('../src/rows.cjs');
const profile='a'.repeat(64),p={abi:'TABI-R1',converter:'5.0.0-audit-safe',records:[{n:2,p:core.pack27('ma'),r:1},{raw:' 😀\r\n\ud800'},{n:4,p:core.pack27('toiy')}]};
const b=wire.pack(p,profile);assert.deepEqual(wire.unpack(b,profile),p);assert.deepEqual(wire.unpack(wire.pack({...p,records:[]},profile),profile).records,[]);
assert.throws(()=>wire.unpack(b,'b'.repeat(64)));for(const idx of [0,4,8,12,16,48,80,b.length-1]){const t=Buffer.from(b);t[idx]^=1;assert.throws(()=>wire.unpack(t,profile));}
assert.throws(()=>wire.unpack(b.subarray(0,-1),profile));assert.throws(()=>wire.pack({...p,records:[{n:1,p:[255,255,255]}]},profile));
const qs=['trit','int4','int8','fp16','fp32'].map(m=>core.quantize([0,1,-1,.75,-.125],m)),model=rows.pack(qs);assert.deepEqual(rows.unpack(model),qs);
const t=Buffer.from(model);t[t.length-1]^=1;assert.throws(()=>rows.unpack(t));assert.throws(()=>rows.pack([{mode:'trit',n:1,scale:1,bytes:new Uint8Array([3])}]));
console.log('Wire/row integrity checks passed');
