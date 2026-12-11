'use strict';
const fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
// Authorized local dependency only. Pin before loading; local JS executes with process privileges.
function loadConverter(file,sha256){
 if(!/^[0-9a-f]{64}$/.test(sha256||''))throw Error('expected SHA-256 required');
 const p=path.resolve(file),actual=crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
 if(actual!==sha256)throw Error('converter hash mismatch');
 const codec=require(p);
 if(codec.VERSION!=='5.0.0-audit-safe'||!codec.selfTest?.().ok)throw Error('converter profile/self-test');
 return codec;
}
module.exports={loadConverter};
