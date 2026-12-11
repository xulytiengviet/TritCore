'use strict';
// Single encoded-word research task; no silent removal of unsupported spans.
const fs=require('node:fs'),crypto=require('node:crypto'),core=require('../src/core.cjs'),{loadConverter}=require('../src/converter.cjs');
const [converter,profile,input,rights,output]=process.argv.slice(2);if(!output)throw Error('prepare converter sha256 input.jsonl rights.json output.json');
const bytes=fs.readFileSync(input),manifest=JSON.parse(fs.readFileSync(rights,'utf8')),hash=crypto.createHash('sha256').update(bytes).digest('hex');
if(manifest.sha256!==hash||manifest.academic_use!==true||typeof manifest.source!=='string'||!manifest.source||typeof manifest.license!=='string'||!manifest.license)throw Error('data rights manifest required');
const codec=loadConverter(converter,profile),seen=new Set(),data=[];
for(const line of bytes.toString('utf8').split(/\r?\n/).filter(Boolean)){
 const item=JSON.parse(line);
 if(typeof item.text!=='string'||typeof item.label!=='string'||!item.label||!['train','test'].includes(item.split)||seen.has(item.text))throw Error('invalid/duplicate example');
 seen.add(item.text);const r=core.encode(item.text,codec).records;
 if(r.length!==1||r[0].raw!==undefined)throw Error('unsupported single-word example; explicit abstention');
 data.push({p:r[0].p,n:r[0].n,r:r[0].r??0,label:item.label,split:item.split});
}
fs.writeFileSync(output,JSON.stringify({format:'TC-LLS-DATA-1',profile,data_sha256:hash,rights:manifest,records:data},null,2));
