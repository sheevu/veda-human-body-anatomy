import {readFileSync,writeFileSync,readdirSync,statSync} from 'node:fs';
const base='public/models/atlas/';
const manifests=['manifest.json','supplement/manifest.json','curves/manifest.json'].map(p=>JSON.parse(readFileSync(base+p)));
const parts=manifests.flatMap(m=>m.parts);
const files=readdirSync(base+'web').filter(f=>f.endsWith('.glb')).map(name=>{const b=readFileSync(base+'web/'+name);const j=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());return {name,bytes:b.length,extensions:j.extensionsUsed,meshes:j.meshes.length,textures:j.textures?.length||0}});
const result={date:'2026-11-17',total:parts.length,unique:new Set(parts.map(p=>p.id)).size,latinLabels:Object.keys(JSON.parse(readFileSync(base+'labels.json')).labels).length,systems:Object.fromEntries([...new Set(parts.map(p=>p.system))].map(s=>[s,parts.filter(p=>p.system===s).length])),webFiles:files,webBytes:files.reduce((n,f)=>n+f.bytes,0),source:manifests[0].source,excluded:manifests[0].excluded};
writeFileSync('output/anatomy-upgrade/asset-audit.json',JSON.stringify(result,null,2));console.log(JSON.stringify({...result,excluded:result.excluded.length}));
