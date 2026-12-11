'use strict';
// TCW1 packed model rows. Each scale is IEEE binary64 LE; no executable deserialization.
const core=require('./core.cjs'),crypto=require('node:crypto');
const modes=['trit','int4','int8','fp16','fp32'],LIMIT=64*1024*1024;
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
function validate(q){check(q&&Number.isInteger(q.n)&&q.n>0&&q.n<=1048576,'row dimension');core.dot(q,Array(q.n).fill(0))}
function pack(rows){
 check(Array.isArray(rows)&&rows.length>0&&rows.length<=65536,'rows');
 const chunks=[];let total=0;
 for(const q of rows){validate(q);const h=Buffer.alloc(17);h[0]=modes.indexOf(q.mode);h.writeUInt32LE(q.n,1);h.writeDoubleLE(q.scale,5);h.writeUInt32LE(q.bytes.length,13);total+=17+q.bytes.length;check(total<=LIMIT,'row limit');chunks.push(h,Buffer.from(q.bytes))}
 const payload=Buffer.concat(chunks,total),h=Buffer.alloc(44);h.write('TCW1');h.writeUInt32LE(rows.length,4);h.writeUInt32LE(total,8);crypto.createHash('sha256').update(payload).digest().copy(h,12);return Buffer.concat([h,payload]);
}
function unpack(b){
 check(Buffer.isBuffer(b)&&b.length>=44&&b.length<=LIMIT+44&&b.toString('ascii',0,4)==='TCW1','row frame');
 const count=b.readUInt32LE(4),len=b.readUInt32LE(8),p=b.subarray(44);check(count>0&&count<=65536&&count*17<=len&&len===p.length&&crypto.createHash('sha256').update(p).digest().equals(b.subarray(12,44)),'row integrity');
 const rows=[];let i=0;while(i<len){check(rows.length<count&&i+17<=len,'row header');const mode=modes[p[i]],n=p.readUInt32LE(i+1),scale=p.readDoubleLE(i+5),size=p.readUInt32LE(i+13);i+=17;check(mode&&n>0&&n<=1048576&&i+size<=len,'row fields');const q={mode,n,scale,bytes:new Uint8Array(p.subarray(i,i+size))};i+=size;validate(q);rows.push(q)}check(rows.length===count,'row count');return rows;
}
module.exports={pack,unpack};
