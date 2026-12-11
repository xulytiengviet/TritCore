'use strict';
const c=require('node:crypto');
const MODES=['trit','int4','int8','fp16','fp32'];
function header(m){if(m.version!==1||m.publisher!=='Long Ngo'||m.license!=='TritCore-Academic-NC-1.0'||!MODES.includes(m.precision)||typeof m.model!=='string'||!m.model||!/^([a-f0-9]{64})$/.test(m.profile))throw Error('invalid manifest');return Buffer.from(JSON.stringify([m.version,m.publisher,m.license,m.model,m.precision,m.profile]));}
function keyCheck(k){if(!Buffer.isBuffer(k)||k.length!==32)throw Error('32-byte external AES key required')}
function seal(payload,manifest,key,privateKey){keyCheck(key);const aad=header(manifest),nonce=c.randomBytes(12),cipher=c.createCipheriv('aes-256-gcm',key,nonce);cipher.setAAD(aad);const body=Buffer.concat([cipher.update(payload),cipher.final()]),tag=cipher.getAuthTag();const signed=Buffer.concat([aad,nonce,tag,body]);return {manifest:{...manifest},nonce,tag,body,signature:c.sign(null,signed,privateKey)}}
function open(pkg,key,publicKey,expectedProfile){keyCheck(key);const aad=header(pkg.manifest);if(pkg.manifest.profile!==expectedProfile||pkg.nonce.length!==12||pkg.tag.length!==16)throw Error('profile or framing mismatch');if(!c.verify(null,Buffer.concat([aad,pkg.nonce,pkg.tag,pkg.body]),publicKey,pkg.signature))throw Error('signature rejected');const d=c.createDecipheriv('aes-256-gcm',key,pkg.nonce);d.setAAD(aad);d.setAuthTag(pkg.tag);return Buffer.concat([d.update(pkg.body),d.final()])}
module.exports={seal,open};
