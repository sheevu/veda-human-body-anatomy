import {useEffect,useState} from 'react';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {Mesh,Texture,type Group} from 'three';
import {DetailCache} from './detail-cache.js';
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const cache=new DetailCache(async(url:string)=>(await loader.loadAsync(url)).scene,(scene:Group)=>{
 const geometries=new Set<any>(),materials=new Set<any>(),textures=new Set<Texture>();
 scene.traverse(o=>{if(o instanceof Mesh){geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){materials.add(m);Object.values(m).forEach(value=>{if(value instanceof Texture)textures.add(value)})}}});
 textures.forEach(t=>t.dispose());materials.forEach(m=>m.dispose());geometries.forEach(g=>g.dispose());
});
export function useInspectionAsset(url:string,low:boolean){
 const [result,setResult]=useState<{url:string;scene?:Group;failed?:boolean}>({url});
 useEffect(()=>{let live=true;cache.setCapacity(low?3:6);const lease=cache.acquire(url);lease.promise.then((scene:Group)=>{if(live)setResult({url,scene})}).catch(()=>{if(live)setResult({url,failed:true})});return()=>{live=false;lease.release()}},[url,low]);
 return result.url===url?result:{url};
}
