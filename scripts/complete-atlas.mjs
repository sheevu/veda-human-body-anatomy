import fs from 'node:fs';
import crypto from 'node:crypto';
import {OBJLoader} from 'three/addons/loaders/OBJLoader.js';
const root='public/models/atlas', atlas=JSON.parse(fs.readFileSync(`${root}/manifest.json`)), obj=JSON.parse(fs.readFileSync('public/models/obj/manifest.json'));
// Register reference atlases with a uniform scale and translation from matching bones.
const pairs=atlas.parts.filter(p=>p.system==='skeleton').flatMap(p=>{const q=obj.parts.find(q=>q.name===p.name);return q?[[p.center,q.center]]:[]});
const mean=side=>[0,1,2].map(i=>pairs.reduce((s,p)=>s+p[side][i],0)/pairs.length),a=mean(0),b=mean(1);
let numerator=0,denominator=0;for(const [p,q] of pairs)for(let i=0;i<3;i++){numerator+=(p[i]-a[i])*(q[i]-b[i]);denominator+=(q[i]-b[i])**2;}
const scale=numerator/denominator,offset=a.map((v,i)=>v-scale*b[i]);
const transform=v=>v.map((n,i)=>n*scale+offset[i]);
const residual=Math.sqrt(pairs.reduce((s,[p,q])=>s+p.reduce((t,v,i)=>t+(v-transform(q)[i])**2,0),0)/pairs.length);
const selected=obj.parts.filter(p=>/^(Left kidney|Right kidney|Skin)$/.test(p.name)||/part of (jejunum|ileum)$/.test(p.name));
fs.mkdirSync(`${root}/supplement`,{recursive:true});const parts=[];
for(const p of selected){
 const id=p.name==='Left kidney'?'kidney-left':p.name==='Right kidney'?'kidney-right':p.name==='Skin'?'outer-body':`intestines-${p.id.toLowerCase()}`;
 const source=fs.readFileSync(`public${p.url}`,'utf8');if(!source.includes('BodyParts3D'))throw Error('Missing source notice');
 const scene=new OBJLoader().parse(source);const positions=[],normals=[];
 scene.traverse(o=>{if(!o.isMesh)return;const pos=o.geometry.attributes.position,n=o.geometry.attributes.normal;for(let i=0;i<pos.count;i++){const raw=[pos.getX(i),pos.getY(i),pos.getZ(i)],v=raw.map((x,j)=>(x-obj.transform.origin[j])*obj.transform.scale);positions.push(...transform([v[0],v[2],-v[1]]));normals.push(n.getX(i),n.getZ(i),-n.getY(i));}});
 const lo=[0,1,2].map(i=>positions.filter((_,j)=>j%3===i).reduce((a,b)=>Math.min(a,b),Infinity)),hi=[0,1,2].map(i=>positions.filter((_,j)=>j%3===i).reduce((a,b)=>Math.max(a,b),-Infinity));
 // Deduplicate identical position/normal pairs without merging structures or reducing anatomy.
 const unique=new Map(),compactPositions=[],compactNormals=[],indices=[];
 for(let i=0;i<positions.length;i+=3){const key=[...positions.slice(i,i+3),...normals.slice(i,i+3)].join(',');let index=unique.get(key);if(index===undefined){index=unique.size;unique.set(key,index);compactPositions.push(...positions.slice(i,i+3));compactNormals.push(...normals.slice(i,i+3));}indices.push(index);}
 const pos=Buffer.from(new Float32Array(compactPositions).buffer),norm=Buffer.from(new Float32Array(compactNormals).buffer),indexBuffer=Buffer.from(new Uint32Array(indices).buffer),bin=Buffer.concat([pos,norm,indexBuffer]);
 const doc={asset:{version:'2.0',copyright:'BodyParts3D, © DBCLS; CC BY-SA 2.1 Japan'},scene:0,scenes:[{nodes:[0]}],nodes:[{name:id,mesh:0,extras:{atlasId:id}}],meshes:[{primitives:[{attributes:{POSITION:0,NORMAL:1},material:0}]}],materials:[{doubleSided:true,pbrMetallicRoughness:{baseColorFactor:p.name==='Skin'?[.55,.34,.23,1]:[.5,.18,.2,1],metallicFactor:0,roughnessFactor:.65}}],buffers:[{byteLength:bin.length}],bufferViews:[{buffer:0,byteOffset:0,byteLength:pos.length},{buffer:0,byteOffset:pos.length,byteLength:norm.length}],accessors:[{bufferView:0,componentType:5126,count:positions.length/3,type:'VEC3',min:lo,max:hi},{bufferView:1,componentType:5126,count:normals.length/3,type:'VEC3'}]};
 doc.accessors[0].count=compactPositions.length/3;doc.accessors[1].count=compactNormals.length/3;doc.meshes[0].primitives[0].indices=2;doc.bufferViews.push({buffer:0,byteOffset:pos.length+norm.length,byteLength:indexBuffer.length});doc.accessors.push({bufferView:2,componentType:5125,count:indices.length,type:'SCALAR'});
 let json=Buffer.from(JSON.stringify(doc));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);const header=Buffer.alloc(20);header.writeUInt32LE(0x46546c67,0);header.writeUInt32LE(2,4);header.writeUInt32LE(28+json.length+bin.length,8);header.writeUInt32LE(json.length,12);header.writeUInt32LE(0x4e4f534a,16);const bh=Buffer.alloc(8);bh.writeUInt32LE(bin.length);bh.writeUInt32LE(0x004e4942,4);const glb=Buffer.concat([header,json,bh,bin]);fs.writeFileSync(`${root}/supplement/${id}.glb`,glb);
 parts.push({id,name:p.name,sourceName:p.id,system:p.name==='Skin'?'surface':'viscera',center:lo.map((v,i)=>(v+hi[i])/2),size:lo.map((v,i)=>hi[i]-v),url:`/models/atlas/supplement/${id}.glb`,triangles:positions.length/9,bytes:glb.length,sha256:crypto.createHash('sha256').update(glb).digest('hex'),license:'CC-BY-SA-2.1-JP'});
}
fs.writeFileSync(`${root}/supplement/manifest.json`,JSON.stringify({source:'BodyParts3D supplied OBJ collection',license:'CC-BY-SA-2.1-JP',registration:{matchedBones:pairs.length,scale,offset,rmsResidual:residual,note:'Generic reference registration, not patient-specific anatomy'},parts},null,2));
console.log({parts:parts.length,bytes:parts.reduce((s,p)=>s+p.bytes,0),matchedBones:pairs.length,residual});
