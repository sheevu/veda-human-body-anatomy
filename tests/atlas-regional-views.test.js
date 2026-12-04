import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inRegionalView,regionalViews} from '../src/atlas-regional-views.js';
import {initialAtlasState,atlasTransition} from '../src/atlas-view-state.js';
const atlas=JSON.parse(readFileSync(new URL('../public/models/atlas/manifest.json',import.meta.url)));
test('regional views resolve actual source meshes across anatomical systems',()=>{
 for(const region of regionalViews){
  const parts=atlas.parts.filter(p=>inRegionalView(p,region.id));
  assert.ok(parts.length>10,`${region.id} has insufficient geometry`);
  assert.ok(parts.some(p=>p.system==='skeleton'),`${region.id} lacks skeleton`);
  assert.ok(parts.some(p=>p.system==='muscles'),`${region.id} lacks muscles`);
 }
});
test('laterality and region boundaries distinguish limbs from torso and head',()=>{
 assert.equal(inRegionalView({center:[.7,.5,0]},'arm'),true);
 assert.equal(inRegionalView({center:[-.7,.5,0]},'arm'),false);
 assert.equal(inRegionalView({center:[-.2,-1.5,0]},'leg'),true);
 assert.equal(inRegionalView({center:[.2,-1.5,0]},'leg'),false);
 assert.equal(inRegionalView({center:[0,1.8,0]},'head'),true);
 assert.equal(inRegionalView({center:[0,1.8,0]},'chest'),false);
});
test('rendering modes preserve selection and reset clears all rendering changes',()=>{
 const original={...initialAtlasState(),selected:['example'],hidden:['hidden']};
 let state=original;
 for(const type of ['ghost','wireframe','slice'])state=atlasTransition(state,{type});
 assert.deepEqual(state.selected,original.selected);
 assert.deepEqual(state.hidden,original.hidden);
 assert.equal(state.ghost&&state.wireframe&&state.slice,true);
 assert.equal(atlasTransition(state,{type:'slicePosition',value:999}).slicePosition,2.5);
 assert.deepEqual(atlasTransition(state,{type:'reset'}),initialAtlasState());
 assert.equal(original.ghost,false);
});
