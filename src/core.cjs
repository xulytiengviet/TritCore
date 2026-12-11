'use strict';
// Copyright (c) 2026 Long Ngo. Academic research only; see LICENSE.
function assert(ok,msg="invalid input"){if(!ok)throw Error(msg)}

function digit(s){const k="abcdefghijklmnopqrstuvwxyz ".indexOf(s);assert(s.length===1&&k>=0,"Base27 alphabet");return k}

function pack27(s){assert(typeof s==="string"&&s.length<=1048576);const out=[];for(let i=0;i<s.length;i+=5){let n=0;for(const c of s.slice(i,i+5))n=n*27+digit(c);out.push(n>>>16,n>>>8&255,n&255)}return out}

function* digits27(bytes,n){assert(Number.isSafeInteger(n)&&n>=0&&n<=1048576&&bytes.length===3*Math.ceil(n/5),"Base27 length");for(let i=0,j=0;i<n;i+=5,j+=3){const m=Math.min(5,n-i);let v=0;for(let k=0;k<3;k++){const b=bytes[j+k];assert(Number.isInteger(b)&&b>=0&&b<=255,"byte");v=v*256+b}assert(v<27**m,"noncanonical Base27 block");let p=27**(m-1);for(let k=0;k<m;k++){yield Math.floor(v/p)%27;p/=27}}}

function unpack27(bytes,n){return Array.from(digits27(bytes,n),x=>"abcdefghijklmnopqrstuvwxyz "[x]).join("")}

function trits(x){assert(Number.isInteger(x)&&x>=0&&x<27,"Base27 digit");return [Math.floor(x/9)-1,Math.floor(x/3)%3-1,x%3-1]}

function candidates(codec,code){assert(codec.VERSION==="5.0.0-audit-safe","converter version");const a=codec.inspectWord(code,"cvss");assert(Array.isArray(a.candidates),"candidate API");if(!a.sources?.length)return [];return [...new Set(a.candidates.filter(x=>typeof x==="string"&&codec.fromCqn(x).cvss===code))].sort()}

function encode(text,codec){assert(typeof text==="string"&&text.length<=1048576,"input");assert(codec.VERSION==="5.0.0-audit-safe","converter version");const records=[];for(const m of text.matchAll(/[\p{L}\p{M}]+|[^\p{L}\p{M}]+/gu)){const x=m[0];let rec={raw:x};if(x.length<=64&&/^[\p{L}\p{M}]+$/u.test(x)){const c=codec.fromCqn(x).cvss;if(typeof c==="string"&&/^[a-z]{1,26}$/.test(c)){const a=candidates(codec,c),i=a.indexOf(x);if(i>=0&&a.length<=27){rec={n:c.length,p:pack27(c)};if(a.length>1)rec.r=i}}}records.push(rec)}return {abi:"TABI-R1",converter:codec.VERSION,records}}

function resolve(rec,codec){const c=unpack27(rec.p,rec.n),a=candidates(codec,c);assert(a.length>0&&a.length<=27,"candidate count");const r=a.length===1?0:rec.r;assert(a.length!==1||rec.r===undefined,"unexpected recovery");assert(Number.isInteger(r)&&r>=0&&r<a.length,"missing or invalid recovery");return a[r]}

function restore(packet,codec){assert(packet.abi==="TABI-R1"&&packet.converter===codec.VERSION&&Array.isArray(packet.records),"ABI");return packet.records.map(r=>{if(typeof r.raw==="string"){assert(r.p===undefined&&r.n===undefined&&r.r===undefined,"raw record");return r.raw}return resolve(r,codec)}).join("")}

function roundEven(x){const f=Math.floor(x),d=x-f;return d>0.5||(d===0.5&&f%2===1)?f+1:f}

function halfBits(x){assert(Number.isFinite(x),"nonfinite");const s=x<0||Object.is(x,-0)?32768:0,a=Math.abs(x);assert(a<=65504,"FP16 overflow");if(a<2**-14)return s+roundEven(a*2**24);let e=Math.floor(Math.log2(a)),m=roundEven((a/2**e-1)*1024);if(m===1024){e++;m=0}return s+(e+15)*1024+m}

function halfValue(b){const s=b&32768?-1:1,e=b>>10&31,m=b&1023;assert(e!==31,"FP16 nonfinite");return s*(e===0?m*2**-24:(1+m/1024)*2**(e-15))}

function quantize(values,mode){assert(Array.isArray(values)&&values.length>0&&values.length<=1048576&&values.every(Number.isFinite),"weights");assert(["trit","int4","int8","fp16","fp32"].includes(mode),"precision");const n=values.length;let max=0;for(const x of values)max=Math.max(max,Math.abs(x));let scale=1,b;if(mode==="trit"){scale=max||1;b=new Uint8Array(Math.ceil(n/4));values.forEach((x,i)=>{const q=Math.abs(x)/scale<0.5?0:Math.sign(x);b[i>>2]|=(q+1)<<((i%4)*2)})}else if(mode==="int4"||mode==="int8"){const limit=mode==="int4"?7:127;scale=max?max/limit||max:1;b=new Uint8Array(mode==="int4"?Math.ceil(n/2):n);values.forEach((x,i)=>{const q=Math.max(-limit,Math.min(limit,Math.round(x/scale)));if(mode==="int4")b[i>>1]|=(q&15)<<((i%2)*4);else b[i]=q&255})}else{const size=mode==="fp16"?2:4;b=new Uint8Array(n*size);const d=new DataView(b.buffer);values.forEach((x,i)=>{if(size===2)d.setUint16(i*2,halfBits(x),true);else{assert(Number.isFinite(Math.fround(x)),"FP32 overflow");d.setFloat32(i*4,x,true)}})}return {mode,n,scale,bytes:b}}

function validateRow(q){assert(Number.isSafeInteger(q.n)&&q.n>0&&q.n<=1048576&&Number.isFinite(q.scale)&&q.scale>0&&q.bytes instanceof Uint8Array,"row");const sizes={trit:Math.ceil(q.n/4),int4:Math.ceil(q.n/2),int8:q.n,fp16:2*q.n,fp32:4*q.n};assert(Object.hasOwn(sizes,q.mode)&&q.bytes.length===sizes[q.mode],"precision/length");if(q.mode==="trit"&&q.n%4)assert(q.bytes.at(-1)>>(2*(q.n%4))===0,"padding");if(q.mode==="int4"&&q.n%2)assert(q.bytes.at(-1)>>4===0,"padding");if(q.mode.startsWith("fp"))assert(q.scale===1,"float scale")}

function weight(q,i){let b=q.bytes,x;if(q.mode==="trit"){x=b[i>>2]>>((i%4)*2)&3;assert(x!==3,"invalid trit");return (x-1)*q.scale}if(q.mode==="int4"){x=b[i>>1]>>((i%2)*4)&15;assert(x!==8,"invalid INT4");return (x>=8?x-16:x)*q.scale}if(q.mode==="int8"){x=b[i];assert(x!==128,"invalid INT8");return (x>=128?x-256:x)*q.scale}const d=new DataView(b.buffer,b.byteOffset,b.byteLength);x=q.mode==="fp16"?halfValue(d.getUint16(i*2,true)):d.getFloat32(i*4,true);assert(Number.isFinite(x),"nonfinite weight");return x}

function* features(rec,codec,width=26){assert(Number.isInteger(width)&&width>=1&&width<=26&&rec.raw===undefined&&Number.isInteger(rec.n)&&rec.n>=1&&rec.n<=width,"unsupported record");const code=unpack27(rec.p,rec.n);const a=candidates(codec,code),r=a.length===1?0:rec.r;assert(a.length>0&&a.length<=27&&(a.length!==1||rec.r===undefined)&&Number.isInteger(r)&&r>=0&&r<a.length,"recovery");for(const id of digits27(rec.p,rec.n))yield*trits(id);for(let i=rec.n;i<width;i++)yield* [0,0,0];yield*trits(rec.n);yield*trits(r)}

function project(rec,codec,rows,width=26){assert(Array.isArray(rows)&&rows.length>0,"rows");return rows.map(q=>{validateRow(q);assert(q.n===3*(width+2),"dimension");let y=0,i=0;for(const x of features(rec,codec,width)){const w=weight(q,i++);y+=x*w}assert(Number.isFinite(y),"projection overflow");return y})}

function dot(q,x){validateRow(q);assert(Array.isArray(x)&&x.length===q.n&&x.every(Number.isFinite),"activation");let y=0;for(let i=0;i<x.length;i++)y+=x[i]*weight(q,i);assert(Number.isFinite(y),"dot overflow");return y}
module.exports={pack27,unpack27,trits,encode,restore,features,project,dot,quantize,halfBits,halfValue};
