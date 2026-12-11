#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),sdk=require('./src/sdk.cjs'),{runBitNet}=require('./src/bitnet-bridge.cjs');
const [op,...args]=process.argv.slice(2);
try{
 if(op==='encode'||op==='restore'){const [converter,sha,input,output]=args;if(args.length!==4)throw Error('encode|restore converter sha256 input output');const s=sdk.createSession(converter,sha);if(op==='encode'){const raw=fs.readFileSync(input);const text=raw.toString('utf8');if(!Buffer.from(text,'utf8').equals(raw))throw Error('invalid UTF-8');fs.writeFileSync(output,s.encode(text));}else fs.writeFileSync(output,s.restore(fs.readFileSync(input)),'utf8');}
 else if(op==='bitnet-baseline'){const [root,model,prompt]=args;if(args.length!==3)throw Error('bitnet-baseline root model prompt');console.log(JSON.stringify(runBitNet({root,model,prompt}),null,2));}
 else if(op==='version')console.log('TritCore 1.0.0 Research Edition');
 else throw Error('commands: version | encode | restore | bitnet-baseline');
}catch(e){console.error(e.message);process.exitCode=1}
