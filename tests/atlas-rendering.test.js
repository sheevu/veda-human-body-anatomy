import test from 'node:test';
import assert from 'node:assert/strict';
import {MeshStandardMaterial,Vector3} from 'three';
import {sectionPlane,explodedCenter,efficientDevice,applyRenderStyle,configureAnatomyMaterial} from '../src/atlas-rendering.js';
import {initialAtlasState,atlasTransition} from '../src/atlas-view-state.js';

test('all three section planes reject only the clipped side used by raycasting',()=>{
 for(const [sliceAxis,point] of [['axial',[0,1,0]],['sagittal',[1,0,0]],['coronal',[0,0,1]]]){
  const plane=sectionPlane({sliceAxis,slicePosition:.2});
  assert.ok(plane.distanceToPoint(new Vector3(...point))<0);
  assert.ok(plane.distanceToPoint(new Vector3())>0);
 }
});
test('display displacement preserves source coordinates and restores exactly',()=>{
 const part={center:[.2,.8,.1]};const original=structuredClone(part);
 assert.equal(explodedCenter(part,.5)[1],.8);
 assert.ok(explodedCenter(part,.5)[0]>.2);
 assert.deepEqual(explodedCenter(part,0),part.center);
 assert.deepEqual(part,original);
 assert.ok(explodedCenter({center:[0,0,0]},.5).every(Number.isFinite));
});
test('material uniforms do not recompile on hover or moving a clipping plane',()=>{
 const material=new MeshStandardMaterial();configureAnatomyMaterial(material);
 const state={...initialAtlasState(),slice:true};const part={system:'viscera'};
 applyRenderStyle(material,part,state);const version=material.version;
 applyRenderStyle(material,part,{...state,slicePosition:.6,hover:'a',holographic:true});
 assert.equal(material.version,version);
 assert.equal(material.userData.rim.value,.42);
 assert.equal(material.clippingPlanes[0].constant,.6);
 material.dispose();
});
test('render actions preserve selection and reset all display transforms',()=>{
 let state={...initialAtlasState(),selected:['heart']};
 for(const action of [{type:'holographic'},{type:'explode'},{type:'sliceAxis',id:'coronal'}])state=atlasTransition(state,action);
 assert.deepEqual(state.selected,['heart']);assert.equal(state.sliceAxis,'coronal');
 assert.deepEqual(atlasTransition(state,{type:'reset'}),initialAtlasState());
});
test('small or constrained devices default to efficient rendering',()=>{
 assert.equal(efficientDevice({width:390}),true);
 assert.equal(efficientDevice({cores:4}),true);
 assert.equal(efficientDevice({memory:4}),true);
 assert.equal(efficientDevice({width:1440,cores:8,memory:8}),false);
 assert.deepEqual(initialAtlasState(true).layers,['skeleton','viscera']);
 assert.equal(atlasTransition(initialAtlasState(true),{type:'select',id:'nerve',system:'nervous'}).layers.includes('nervous'),true);
});
