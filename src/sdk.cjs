'use strict';
const core=require('./core.cjs'),wire=require('./wire.cjs'),rows=require('./rows.cjs'),protection=require('./protection.cjs'),{loadConverter}=require('./converter.cjs');
function createSession(file,profile){
 const codec=loadConverter(file,profile);
 return Object.freeze({profile,encode:text=>wire.pack(core.encode(text,codec),profile),restore:frame=>core.restore(wire.unpack(frame,profile),codec),project:(frame,weights,width=26)=>wire.unpack(frame,profile).records.map((r,index)=>r.raw!==undefined?{index,kind:'raw',raw:r.raw}:{index,kind:'encoded',values:core.project(r,codec,weights,width)})});
}
module.exports={...core,wire,rows,protection,modelPackage:require('./model-package.cjs'),createSession};
