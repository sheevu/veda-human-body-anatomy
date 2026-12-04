import {useEffect,useMemo,useRef,useState} from 'react';
import {useThree,type ThreeEvent} from '@react-three/fiber';
import {Html} from '@react-three/drei';
import {Group,Mesh,MeshStandardMaterial,Material,DoubleSide,TextureLoader,SRGBColorSpace} from 'three';
import {OBJLoader} from 'three/addons/loaders/OBJLoader.js';
import {MTLLoader} from 'three/addons/loaders/MTLLoader.js';
import {applyRenderStyle,configureAnatomyMaterial} from './atlas-rendering.js';
import {isPartVisible} from './atlas-view-state.js';
import type {AtlasManifest,AtlasPart} from './atlas';
export type ViewState={selected:string[];hidden:string[];layers:string[];isolated:string[]|null;opacity:number;pins:string[];multi:boolean;fascia:boolean;layerOpacity?:Record<string,number>;ghost?:boolean;wireframe?:boolean;slice?:boolean;sliceAxis?:string;slicePosition?:number;holographic?:boolean};
export function partColor(part:AtlasPart){const n=part.name.toLowerCase();if(/tendon|aponeurosis|fascia|ligament/.test(n))return '#e1ddcb';if(part.system==='vessels')return /vein|venous/.test(n)?'#3174ba':'#c7474e';return ({muscles:'#bc7366',skeleton:'#e9dec6',joints:'#a5c3c3',nervous:'#d0b755',lymphatic:'#8baf73',viscera:'#b97e82',surface:'#c29d88'} as Record<string,string>)[part.system]||'#b77a7b'}
export function disposeObject(group:Group){group.traverse(o=>{if(o instanceof Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material]){const mat=m as MeshStandardMaterial;mat.map?.dispose();mat.normalMap?.dispose();m.dispose()}}})}
/** Load original local OBJ files with bounded concurrency. All parts keep a common transform. */
export default function ObjLayer({system,atlas,state,onSelect}:{system:string;atlas:AtlasManifest;state:ViewState;onSelect:(id:string)=>void}){
 const {invalidate}=useThree();const group=useMemo(()=>new Group(),[system,atlas]);const stateRef=useRef(state);stateRef.current=state;
 const [progress,setProgress]=useState({done:0,total:0,failed:0}),[retry,setRetry]=useState(0);
 const parts=useMemo(()=>atlas.parts.filter(p=>p.system===system),[atlas,system]);
 function style(){group.traverse(o=>{if(!(o instanceof Mesh))return;const p=o.userData.part as AtlasPart;const s=stateRef.current,selected=s.selected.includes(p.id);o.visible=isPartVisible(s,p);const m=o.material as MeshStandardMaterial;m.color.set(selected?'#efd297':o.userData.baseColor);m.emissive.set(selected?'#5f3f1c':'#000000');m.emissiveIntensity=.3;m.opacity=selected?1:s.ghost?Math.min(.16,s.layerOpacity?.[p.system]??s.opacity):s.layerOpacity?.[p.system]??s.opacity;applyRenderStyle(m,p,s)});invalidate()}
 useEffect(()=>{let stopped=false,index=0,done=0,failed=0;const abort=new AbortController();setProgress({done:0,total:parts.length,failed:0});
  const read=async(url:string)=>{const response=await fetch(url,{signal:abort.signal});if(!response.ok)throw Error(`Model returned ${response.status}`);return response.text()};
  async function load(){while(index<parts.length&&!stopped){const part=parts[index++];try{
   const loader=new OBJLoader();if(part.mtl){const mtlText=await read(part.mtl);const materials=new MTLLoader().parse(mtlText,part.mtl.slice(0,part.mtl.lastIndexOf('/')+1));materials.preload();loader.setMaterials(materials)}
   const object=loader.parse(await read(part.url!));
   if(stopped){disposeObject(object);return;}
   const transform=atlas.transform!;object.rotation.x=-Math.PI/2;object.scale.setScalar(transform.scale);object.position.set(-transform.origin[0]*transform.scale,-transform.origin[2]*transform.scale,transform.origin[1]*transform.scale);object.name=part.id;
   object.traverse(o=>{if(!(o instanceof Mesh))return;const old=(Array.isArray(o.material)?o.material[0]:o.material) as MeshStandardMaterial;
    // Use real source texture only when the source mesh has real UV coordinates.
    const map=part.hasUV&&o.geometry.hasAttribute('uv')?old.map:null;
    const m=new MeshStandardMaterial({color:part.mtl?old.color:partColor(part),map:map||null,side:DoubleSide,roughness:.62,metalness:0});
    for(const previous of Array.isArray(o.material)?o.material:[o.material])previous.dispose();configureAnatomyMaterial(m);o.material=m;o.name=part.id;o.userData={atlasId:part.id,part,baseColor:m.color.clone()};
    if(!o.geometry.hasAttribute('normal'))o.geometry.computeVertexNormals();o.geometry.computeBoundingSphere();
    o.raycast=function(raycaster,intersections){if(!this.visible)return;const hits:typeof intersections=[];Mesh.prototype.raycast.call(this,raycaster,hits);intersections.push(...hits.filter(hit=>!(this.material as MeshStandardMaterial).clippingPlanes?.some(plane=>plane.distanceToPoint(hit.point)<0)))};
   });group.add(object);style();
  }catch(e){if(!stopped&&(e as Error).name!=='AbortError')failed++}finally{done++;if(!stopped)setProgress({done,total:parts.length,failed})}
  }}
  Promise.all(Array.from({length:4},load));return()=>{stopped=true;abort.abort();disposeObject(group);group.clear()};
 },[group,parts,atlas,retry]);
 useEffect(style,[state,group]);
 function pick(e:ThreeEvent<MouseEvent>){if(e.delta>5)return;e.stopPropagation();if(e.object.userData.atlasId)onSelect(e.object.userData.atlasId)}
 return <><primitive object={group} dispose={null} onClick={pick}/>{progress.done<progress.total&&<Html position={[0,-2.65,0]} center><div className="aa-load" role="status">Reading local {system}: {progress.done}/{progress.total}</div></Html>}{progress.failed>0&&progress.done===progress.total&&<Html position={[0,-2.65,0]} center><button className="aa-load" onClick={()=>setRetry(v=>v+1)}>{progress.failed} models failed. Retry layer</button></Html>}</>;
}
