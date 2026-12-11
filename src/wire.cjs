'use strict';
// TABI binary interchange, version 1. Little endian lengths; Base27 payload big endian.
const crypto=require('node:crypto'),core=require('./core.cjs');
const LIMIT=16*1024*1024,MAX_RECORDS=1048576;
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const sha=b=>crypto.createHash('sha256').update(b).digest();
function profileBytes(s){check(typeof s==='string'&&/^[0-9a-f]{64}$/.test(s),'profile SHA-256');return Buffer.from(s,'hex')}
function pack(packet,profile){
 check(packet.abi==='TABI-R1'&&packet.converter==='5.0.0-audit-safe'&&Array.isArray(packet.records)&&packet.records.length<=MAX_RECORDS,'packet');
 const chunks=[];let total=0;
 for(const r of packet.records){
  let b;
  if(typeof r.raw==='string'){
   check(r.n===undefined&&r.p===undefined&&r.r===undefined&&r.raw.length>0,'raw record');
   const v=Buffer.from(r.raw,'utf16le');check(v.length<=LIMIT,'raw length');b=Buffer.alloc(5+v.length);b[0]=0;b.writeUInt32LE(v.length,1);v.copy(b,5);
  }else{
   check(Number.isInteger(r.n)&&r.n>=1&&r.n<=26&&Array.isArray(r.p),'encoded record');check(/^[a-z]+$/.test(core.unpack27(r.p,r.n)),'encoded alphabet');
   const has=r.r!==undefined;check(!has||Number.isInteger(r.r)&&r.r>=0&&r.r<27,'recovery');
   b=Buffer.from([has?2:1,r.n,...r.p,...(has?[r.r]:[])]);
  }
  total+=b.length;check(total<=LIMIT,'packet limit');chunks.push(b);
 }
 const payload=Buffer.concat(chunks,total),head=Buffer.alloc(80);
 head.write('TCB1');head.writeUInt16LE(1,4);head.writeUInt16LE(80,6);head.writeUInt32LE(packet.records.length,8);head.writeUInt32LE(total,12);profileBytes(profile).copy(head,16);sha(payload).copy(head,48);
 return Buffer.concat([head,payload]);
}
function unpack(bytes,profile){
 check(Buffer.isBuffer(bytes)&&bytes.length>=80&&bytes.length<=LIMIT+80,'frame size');
 check(bytes.toString('ascii',0,4)==='TCB1'&&bytes.readUInt16LE(4)===1&&bytes.readUInt16LE(6)===80,'frame version');
 check(bytes.subarray(16,48).equals(profileBytes(profile)),'converter profile mismatch');
 const count=bytes.readUInt32LE(8),n=bytes.readUInt32LE(12),payload=bytes.subarray(80);
 check(count<=MAX_RECORDS&&count<=n&&n===payload.length&&sha(payload).equals(bytes.subarray(48,80)),'frame integrity');
 const records=[];let i=0;
 while(i<n){
  check(records.length<count,'record count');const tag=payload[i++];
  if(tag===0){check(i+4<=n,'raw header');const len=payload.readUInt32LE(i);i+=4;check(len>0&&len%2===0&&i+len<=n,'raw length');records.push({raw:payload.toString('utf16le',i,i+len)});i+=len;}
  else{check((tag===1||tag===2)&&i<n,'record tag');const len=payload[i++],size=3*Math.ceil(len/5);check(len>=1&&len<=26&&i+size+(tag===2?1:0)<=n,'encoded length');const p=Array.from(payload.subarray(i,i+size));i+=size;check(/^[a-z]+$/.test(core.unpack27(p,len)),'alphabet');const r={n:len,p};if(tag===2){r.r=payload[i++];check(r.r<27,'recovery')}records.push(r);}
 }
 check(records.length===count,'record count');
 return {abi:'TABI-R1',converter:'5.0.0-audit-safe',records};
}
module.exports={pack,unpack,LIMIT};
