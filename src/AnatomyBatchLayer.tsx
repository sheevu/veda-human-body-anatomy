import {useEffect,useMemo} from 'react';
import {useThree,type ThreeEvent} from '@react-three/fiber';
import {MeshStandardMaterial} from 'three';
import type {Group} from 'three';
import {createAnatomyBatches,updateBatchTransforms} from './anatomy-batches.js';
import {explodedCenter} from './atlas-rendering.js';
import {isPartVisible} from './atlas-view-state.js';
import type {AtlasPart} from './atlas';

export default function AnatomyBatchLayer({scene,parts,state,style,onSelect,onHover,detailedId}:{scene:Group;parts:Map<string,AtlasPart>;state:any;style:(material:MeshStandardMaterial,part:AtlasPart,base:unknown)=>void;onSelect:(id:string)=>void;onHover:(id:string)=>void;detailedId?:string}){
 const {invalidate}=useThree();
 const batch=useMemo(()=>createAnatomyBatches(scene,parts),[scene,parts]);
 useEffect(()=>{
  const scratch=new MeshStandardMaterial();
  for(const {mesh,material,faded,items} of batch.pairs){
   let styled=false;
   items.forEach((item:any,i:number)=>{
    style(scratch,item.part,item.base);
    const visible=item.id!==detailedId&&isPartVisible(state,item.part)&&((scratch.opacity<1)===faded);
    mesh.setVisibleAt(i,visible);mesh.setColorAt(i,scratch.color);
    if(visible&&!styled){style(material,item.part,item.base);material.color.set('white');material.emissive.set('black');styled=true}
   });
  }
  updateBatchTransforms(batch,(part:AtlasPart)=>explodedCenter(part,state.explode));scratch.dispose();invalidate();
 },[batch,state,style,detailedId,invalidate]);
 useEffect(()=>()=>batch.dispose(),[batch]);
 function id(event:ThreeEvent<PointerEvent|MouseEvent>){return event.object.userData.atlasIds?.[(event as unknown as {batchId:number}).batchId] as string|undefined}
 return <primitive object={batch.group} dispose={null} onClick={(e:ThreeEvent<MouseEvent>)=>{const selected=id(e);if(e.delta>5||!selected)return;e.stopPropagation();onSelect(selected)}} onPointerOver={(e:ThreeEvent<PointerEvent>)=>{const selected=id(e);if(selected){e.stopPropagation();onHover(selected)}}} onPointerOut={()=>onHover('')}/>;
}
