'use strict';
const assert=require('node:assert/strict'),c=require('node:crypto'),core=require('../src/core.cjs'),pkg=require('../src/model-package.cjs');
const key=c.randomBytes(32),{privateKey,publicKey}=c.generateKeyPairSync('ed25519');
for(const precision of ['trit','int4','int8','fp16','fp32']){
 const m={version:1,publisher:'Long Ngo',license:'TritCore-Academic-NC-1.0',model:'LLS-reference',precision,profile:'a'.repeat(64)},q=[core.quantize([1,-1,.25],precision)];
 const b=pkg.seal(q,m,key,privateKey);assert.deepEqual(pkg.open(b,key,publicKey,m).rows,q);
 assert.throws(()=>pkg.open(b,key,publicKey,{...m,model:'wrong'}));assert.throws(()=>pkg.open(b,c.randomBytes(32),publicKey,m));
 for(const idx of [0,4,12,b.length-1]){const t=Buffer.from(b);t[idx]^=1;assert.throws(()=>pkg.open(t,key,publicKey,m))}
 assert.throws(()=>pkg.seal([core.quantize([1],'fp32')],{...m,precision:'int4'},key,privateKey));
}
console.log('TCM1 package checks passed: five profiles, wrong key, identity, corruption');
