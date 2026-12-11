'use strict';
// TCM1: signed encrypted TCW1 payload. License conditions are contractual.
const protection=require('./protection.cjs'),rows=require('./rows.cjs');
const LIMIT=64*1024*1024+4096,fields=['version','publisher','license','model','precision','profile'];
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
function canonical(m){check(m&&Object.keys(m).length===fields.length&&fields.every(k=>Object.hasOwn(m,k)),'manifest fields');check(typeof m.model==='string'&&m.model.length>0&&m.model.length<=256,'model identity');return Buffer.from(JSON.stringify(Object.fromEntries(fields.map(k=>[k,m[k]]))))}
function seal(modelRows,manifest,key,privateKey){
 const meta=canonical(manifest);check(modelRows.every(q=>q.mode===manifest.precision),'mixed model precision');const p=protection.seal(rows.pack(modelRows),manifest,key,privateKey);
 check(meta.length<=2048&&p.body.length<=LIMIT&&p.signature.length===64,'package size');const h=Buffer.alloc(12);h.write('TCM1');h.writeUInt32LE(meta.length,4);h.writeUInt32LE(p.body.length,8);
 return Buffer.concat([h,meta,p.nonce,p.tag,p.signature,p.body]);
}
function open(b,key,publicKey,expected){
 check(Buffer.isBuffer(b)&&b.length>=104&&b.length<=LIMIT+4096&&b.toString('ascii',0,4)==='TCM1','package');
 const ml=b.readUInt32LE(4),bl=b.readUInt32LE(8);check(ml>0&&ml<=2048&&bl<=LIMIT&&b.length===12+ml+12+16+64+bl,'framing');
 let i=12;const meta=b.subarray(i,i+ml);i+=ml;const manifest=JSON.parse(meta.toString('utf8'));check(canonical(manifest).equals(meta),'noncanonical manifest');
 check(expected&&typeof expected.model==='string'&&manifest.model===expected.model&&manifest.precision===expected.precision&&manifest.profile===expected.profile,'expected model/profile');
 const nonce=b.subarray(i,i+12);i+=12;const tag=b.subarray(i,i+16);i+=16;const signature=b.subarray(i,i+64);i+=64;
 const payload=protection.open({manifest,nonce,tag,signature,body:b.subarray(i)},key,publicKey,expected.profile);
 const result=rows.unpack(payload);check(result.every(q=>q.mode===manifest.precision),'row precision');return {manifest,rows:result};
}
module.exports={seal,open};
