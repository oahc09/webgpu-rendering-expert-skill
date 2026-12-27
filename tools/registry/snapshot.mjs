// Build or verify a frozen, top-level WebIDL declaration index. No network.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {parse,write} from 'webidl2';
const hash = x => createHash('sha256').update(x).digest('hex');
const [action,file,index]=process.argv.slice(2);
if(!['build','audit'].includes(action)||!index){console.error('node snapshot.mjs build|audit index.idl webgpu_api.json');process.exit(2);}
const raw=readFileSync(file);const ast=parse(raw.toString());
const decl=Object.create(null);const typeCounts={};
for(const x of ast){
 let key=x.type==='includes' ? x.target+' includes '+x.includes : (x.partial?'partial ':'')+x.type+' '+x.name;
 if(x.partial)key+=" ["+x.members.map(m=>m.name??m.type).sort().join(",")+"]";
 if(Object.hasOwn(decl,key))throw Error('duplicate declaration key: '+key);
 typeCounts[x.type]=(typeCounts[x.type]??0)+1;
 decl[key]=[hash(write([x]).replaceAll(/\s+/g,' ').trim()),x.inheritance??null,(x.members??x.values??[]).length];
}
const data={scope:'top-level WebIDL declarations (not resolved/inherited members)',source:'https://www.w3.org/TR/2026/CRD-webgpu-20261116/#idl-index',idlSha256:hash(raw),parser:'webidl2@24.5.0',columns:['declarationDigest','inherits','ownMemberOrValueCount'],typeCounts,declarations:decl};
if(action==='build'){writeFileSync(index, JSON.stringify(data,null,1)+'\n');console.log(JSON.stringify({decl:Object.keys(decl).length,typeCounts}));}
else{
 const ref=JSON.parse(readFileSync(index));const changed=[];
 for(const k of new Set([...Object.keys(ref.declarations),...Object.keys(decl)]))if(JSON.stringify(ref.declarations[k])!==JSON.stringify(decl[k]))changed.push(k);
 const ok=ref.idlSha256===data.idlSha256&&!changed.length&&JSON.stringify(ref.typeCounts)===JSON.stringify(typeCounts);
 console.log(JSON.stringify({status:ok?'PASS':'FAIL',changed,declarations:Object.keys(decl).length,sourceMatches:ref.idlSha256===data.idlSha256}));
 process.exitCode=ok?0:1;
}
