import {BatchedMesh,BufferGeometry,Float32BufferAttribute,Group,Matrix4,Mesh,MeshStandardMaterial,Vector3} from 'three';
import {configureAnatomyMaterial} from './atlas-rendering.js';

// Normalize quantized/interleaved GLTF attributes without touching cached source buffers.
export function batchGeometry(source) {
 const result=new BufferGeometry();
 for(const name of ['position','normal']) {
  const input=source.getAttribute(name);if(!input)continue;
  const values=new Float32Array(input.count*3);
  for(let i=0;i<input.count;i++)values.set([input.getX(i),input.getY(i),input.getZ(i)],i*3);
  result.setAttribute(name,new Float32BufferAttribute(values,3));
 }
 result.setIndex(source.index?Array.from(source.index.array):Array.from({length:result.attributes.position.count},(_,i)=>i));
 if(!result.attributes.normal)result.computeVertexNormals();
 return result;
}
export function createAnatomyBatches(scene,parts) {
 scene.updateMatrixWorld(true);
 const items=[];
 scene.traverse(object=>{
  if(!(object instanceof Mesh))return;
  let ancestor=object;while(ancestor&&!parts.has(ancestor.userData.atlasId||ancestor.name))ancestor=ancestor.parent;
  const id=ancestor?.userData.atlasId||ancestor?.name;if(!parts.has(id))return;
  if(Array.isArray(object.material)||object.geometry.morphAttributes.position||object.isSkinnedMesh)throw Error('Unsupported batch geometry');
  items.push({id,part:parts.get(id),matrix:object.matrixWorld.clone(),geometry:batchGeometry(object.geometry),base:object.material.color.clone()});
 });
 const group=new Group(),pairs=[];
 if(!items.length)return {group,pairs,dispose(){}};
 const vertices=items.reduce((sum,item)=>sum+item.geometry.attributes.position.count,0);
 const indices=items.reduce((sum,item)=>sum+item.geometry.index.count,0);
 // Solid selected/report structures and faded context need separate depth-write policies.
 for(const faded of [false,true]){
  const material=new MeshStandardMaterial({color:'white',roughness:.62});configureAnatomyMaterial(material);
  const mesh=new BatchedMesh(items.length,vertices,indices,material);
  mesh.userData.atlasIds=[];
  for(const item of items){const instance=mesh.addInstance(mesh.addGeometry(item.geometry));mesh.userData.atlasIds[instance]=item.id;mesh.setMatrixAt(instance,item.matrix)}
  const originalRaycast=mesh.raycast;
  mesh.raycast=function(raycaster,intersections){const hits=[];originalRaycast.call(this,raycaster,hits);intersections.push(...hits.filter(hit=>!material.clippingPlanes?.some(plane=>plane.distanceToPoint(hit.point)<0)))};
  group.add(mesh);pairs.push({mesh,material,faded,items});
 }
 for(const item of items)item.geometry.dispose();
 return {group,pairs,dispose(){for(const {mesh,material} of pairs){mesh.dispose();material.dispose()}group.clear()}};
}
export function updateBatchTransforms(batch,centerForPart) {
 const translation=new Matrix4(),offset=new Vector3();
 for(const {mesh,items} of batch.pairs){
  items.forEach((item,i)=>{offset.fromArray(centerForPart(item.part)).sub(new Vector3(...item.part.center));translation.makeTranslation(offset.x,offset.y,offset.z);mesh.setMatrixAt(i,translation.clone().multiply(item.matrix))});
  mesh.computeBoundingBox();mesh.computeBoundingSphere();
 }
}
