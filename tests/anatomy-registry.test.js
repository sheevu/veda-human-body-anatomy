import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {sampleEvidence} from '../src/health-evidence.js';
import {mappedFindings,visualState} from '../src/anatomy-regions.js';
const read=p=>JSON.parse(fs.readFileSync(p));
const registry=read('src/anatomy-registry.json'),atlas=read('public/models/atlas/manifest.json'),supplement=read('public/models/atlas/supplement/manifest.json');
test('all required organ groups resolve to real independently named geometry',()=>{
 const parts=[...atlas.parts,...supplement.parts];
 const names=new Set();
 const files=[...Object.keys(atlas.systems).map(s=>`public/models/atlas/enhanced/${s}.glb`),...supplement.parts.map(p=>'public'+p.url)];
 for(const file of files){const b=fs.readFileSync(file);assert.equal(b.readUInt32LE(0),0x46546c67);assert.equal(b.readUInt32LE(8),b.length);const gltf=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));for(const n of gltf.nodes){if(n.mesh!==undefined){names.add(n.extras?.atlasId||n.name);assert.ok(gltf.meshes[n.mesh].primitives.length);}}}
 for(const region of ['brain','heart','lungs','liver','stomach','pancreas','kidneys','intestines','skeleton','muscles','surface']){
  assert.ok(registry.groups[region].length,region);
  for(const id of registry.groups[region]){const p=parts.find(p=>p.id===id);assert.ok(p,id);assert.ok(names.has(id),`Mesh missing: ${id}`);assert.ok(p.center.every(Number.isFinite));assert.ok(p.size.every(n=>n>0));}
 }
 assert.deepEqual(registry.groups.kidneys,['kidney-left','kidney-right']);
});
test('kidney mapping affects both kidneys, ALT maps liver, glucose maps multiple regions',()=>{
 const sample=sampleEvidence();assert.equal(mappedFindings(sample,'kidneys').length,1);assert.equal(mappedFindings(sample,'liver').length,2);
 for(const id of registry.groups.kidneys)assert.equal(visualState(sample,registry.byId[id]),'normal');
 assert.equal(visualState(sample,'liver'),'attention');assert.equal(visualState(sample,'brain'),'unmapped');assert.equal(visualState(sample,'liver',true),'selected');
 assert.equal(visualState(sample.map(f=>({...f,verified:false})),'liver'),'unmapped');assert.equal(visualState(sample.map(f=>({...f,evidence:'INFERRED'})),'liver'),'unmapped');
 assert.equal(visualState([{...sample[1],range:''}],'liver'),'related');
});
test('supplement keeps attribution, registration evidence and output integrity',()=>{
 assert.equal(supplement.license,'CC-BY-SA-2.1-JP');assert.ok(supplement.registration.matchedBones>100);assert.ok(supplement.registration.rmsResidual<.05);
 for(const p of supplement.parts){const b=fs.readFileSync('public'+p.url);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),p.sha256);assert.equal(b.length,p.bytes);}
 assert.ok(supplement.parts.reduce((s,p)=>s+p.bytes,0)<6_000_000);
});
