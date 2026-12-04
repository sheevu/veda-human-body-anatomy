import {Component,Suspense,useCallback,useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {Canvas,useThree,useFrame,type ThreeEvent} from '@react-three/fiber';
import {Html,OrbitControls,useGLTF,useProgress} from '@react-three/drei';
import {Box3,Mesh,MeshStandardMaterial,Vector3,PerspectiveCamera,DoubleSide,Object3D,Plane} from 'three';
import type {OrbitControls as OrbitControlsType} from 'three-stdlib';
import {ArrowLeft,Camera as CameraIcon,ChevronRight,Crosshair,EyeOff,Layers,Menu,MousePointer2,Pin,RotateCcw,Search,ShieldCheck,Undo2,X,Scan,SlidersHorizontal,Check,Plus,Minus} from 'lucide-react';
import {systems,fitDistance,type AtlasManifest,type AtlasPart} from './atlas';
import {initialAtlasState,atlasTransition,isPartVisible} from './atlas-view-state.js';
import './anatomy-atlas.css';
import {applyRenderStyle,configureAnatomyMaterial,explodedCenter,efficientDevice,tissueProfile} from './atlas-rendering.js';
import {regionalViews,inRegionalView} from './atlas-regional-views.js';
import AnatomyBatchLayer from './AnatomyBatchLayer';
import AnatomyLighting from './AnatomyLighting';
import {useInspectionAsset} from './useInspectionAsset';
import AtlasCallouts from './AtlasCallouts';
import AtlasPerformance from './AtlasPerformance';
import AnatomyInsights from './AnatomyInsights';
import ObjLayer,{partColor} from './ObjLayer';
import {sampleEvidence,evidenceFromReport} from './health-evidence.js';
import {regions,visualState,stateColors,stateLabels,mappedFindings} from './anatomy-regions.js';
import registry from './anatomy-registry.json';
import type {Report} from './types';
const regionById=registry.byId as Record<string,string|null>;
type Finding=ReturnType<typeof sampleEvidence>[number];
function Loading(){
 const [progressState,setProgressState]=useState(useProgress.getState());
 useEffect(()=>{let live=true;const unsubscribe=useProgress.subscribe(next=>queueMicrotask(()=>{if(live)setProgressState(next)}));setProgressState(useProgress.getState());return()=>{live=false;unsubscribe()}},[]);
 const {active,progress,loaded,total}=progressState;
 if(!active)return null;
 return <Html center><div className="aa-load" role="status">Loading anatomy · {Math.round(progress)}%<progress max={total||1} value={loaded}/></div></Html>
}
function appearance(material:MeshStandardMaterial,part:AtlasPart,state:State,findings:Finding[],base:unknown){
 const status=visualState(findings,regionById[part.id],state.selected.includes(part.id)),color=stateColors[status]||(state.hover===part.id?'#c7dbe6':null);
 material.color.set((status==='selected'?null:color)||tissueProfile(part,material.name).color);material.emissive.set(color||'#000000');material.emissiveIntensity=status==='selected'?.12:color?.length?.22:0;
 const opacity=state.selected.includes(part.id)||mappedFindings(findings,regionById[part.id]).length?1:(state.ghost?Math.min(.16,state.layerOpacity?.[part.system]??state.opacity):(state.layerOpacity?.[part.system]??state.opacity));
 material.opacity=state.selected.length&&!state.selected.includes(part.id)&&state.inspectionMode==='context'?Math.min(opacity,state.contextOpacity??.12):opacity;applyRenderStyle(material,part,state);
}

export type State={selected:string[];hidden:string[];layers:string[];isolated:string[]|null;opacity:number;layerOpacity?:Record<string,number>;pins:string[];multi:boolean;fascia:boolean;hover?:string;ghost?:boolean;wireframe?:boolean;slice?:boolean;slicePosition?:number;sliceAxis?:string;holographic?:boolean;explode?:number;region?:string;inspectionMode?:string;contextOpacity?:number;labelsVisible?:boolean};
type Pose={position:[number,number,number];target:[number,number,number]};
type Labels=Record<string,{latin:string;ta2:string}>;
type Command={bounds?:{center:number[];size:number[]};direction?:string;pose?:Pose;revision:number};
const fullBody={center:[0,.05,0],size:[1.85,4.05,.9]};
const layerKeys=['muscles','skeleton','joints','vessels','nervous','viscera','lymphatic','surface'];
function materialColor(part:AtlasPart){
 const name=part.name.toLowerCase();
 if(/tendon|aponeurosis|fascia/.test(name))return '#e5ded0';
 if(part.system==='vessels')return /vein|venous/.test(name)?'#447ac0':'#c8434c';
 return ({muscles:'#b76860',skeleton:'#e9dfc7',joints:'#b8cfcb',nervous:'#d6be6c',lymphatic:'#799e70',viscera:'#a46c7c',surface:'#ba9681'} as Record<string,string>)[part.system]||'#b76860';
}
class ModelBoundary extends Component<{children:ReactNode;name:string;url?:string},{failed:boolean}>{
 state={failed:false};static getDerivedStateFromError(){return {failed:true}}
 render(){return this.state.failed?<Html center><div className="aa-load" role="alert">Could not load {this.props.name}.<button onClick={()=>{if(this.props.url)useGLTF.clear(this.props.url);this.setState({failed:false})}}>Retry model</button></div></Html>:this.props.children}
}
class CanvasBoundary extends Component<{children:ReactNode},{failed:boolean}>{
 state={failed:false};static getDerivedStateFromError(){return {failed:true}}
 render(){return this.state.failed?<div className="aa-webgl-error" role="alert">The 3D renderer is unavailable. Browse Contents or reload to retry.</div>:this.props.children}
}
function AnatomyLayer({system,parts,state,onSelect,findings,low,onHover,bundle,detailedId}:{system:string;parts:Map<string,AtlasPart>;state:State;onSelect:(id:string)=>void;findings:Finding[];low:boolean;onHover:(id:string)=>void;bundle?:string;detailedId?:string}){
 const {scene}=useGLTF(`/models/atlas/${bundle?bundle+'/':'web/'}${system}.glb`);
 const {gl}=useThree();
 const compatible=useMemo(()=>{let ok=true;scene.traverse(o=>{if(o instanceof Mesh&&(Array.isArray(o.material)||o.geometry.morphAttributes.position))ok=false});return ok},[scene]);
 if(!compatible||!gl.extensions.has('WEBGL_multi_draw'))return <LegacyAnatomyLayer {...{system,parts,state,onSelect,findings,low,onHover,bundle,detailedId}}/>;
 return <AnatomyBatchLayer scene={scene} parts={parts} state={state} style={(material,part,base)=>appearance(material,part,state,findings,base)} onSelect={onSelect} onHover={onHover} detailedId={detailedId}/>;
}
function LegacyAnatomyLayer({system,parts,state,onSelect,findings,low,onHover,bundle,detailedId}:{system:string;parts:Map<string,AtlasPart>;state:State;onSelect:(id:string)=>void;findings:Finding[];low:boolean;onHover:(id:string)=>void;bundle?:string;detailedId?:string}){
 const {scene}=useGLTF(`/models/atlas/${bundle?bundle+'/':'web/'}${system}.glb`),{invalidate}=useThree();
 const copy=useMemo(()=>{const clone=scene.clone(true);clone.traverse(object=>{
  if(!(object instanceof Mesh))return;
  let ancestor:Object3D|null=object;while(ancestor&&!parts.has(ancestor.userData.atlasId||ancestor.name))ancestor=ancestor.parent;const id=ancestor?.userData.atlasId||ancestor?.name;object.userData.atlasId=id;const part=parts.get(id);
  const original=(Array.isArray(object.material)?object.material[0]:object.material) as MeshStandardMaterial; object.material=original.clone();configureAnatomyMaterial(object.material);object.userData.basePosition=object.position.clone();object.userData.baseColor=original.color.clone();
  // Invisible meshes must also be excluded from Three.js raycasting.
  object.raycast=function(raycaster,intersections){if(!this.visible)return;const hits:typeof intersections=[];Mesh.prototype.raycast.call(this,raycaster,hits);const planes=(this.material as MeshStandardMaterial).clippingPlanes;intersections.push(...hits.filter(hit=>!planes?.some(plane=>plane.distanceToPoint(hit.point)<0)))};
 });return clone},[scene,parts,system]);
 useEffect(()=>{copy.traverse(object=>{if(!(object instanceof Mesh))return;
  const id=object.userData.atlasId||object.name,part=parts.get(id),selected=state.selected.includes(id);
  object.visible=!!part&&id!==detailedId&&isPartVisible(state,part);
  const material=object.material as MeshStandardMaterial;
  if(part){appearance(material,part,state,findings,object.userData.baseColor);const center=explodedCenter(part,state.explode);object.position.copy(object.userData.basePosition).add(new Vector3(...center).sub(new Vector3(...part.center)));}
 });invalidate()},[copy,state,parts,invalidate,findings,detailedId]);
 useEffect(()=>()=>{copy.traverse(o=>{if(o instanceof Mesh)(o.material as MeshStandardMaterial).dispose()})},[copy]);
 function pick(e:ThreeEvent<MouseEvent>){if(e.delta>5)return;e.stopPropagation();const id=e.object.userData.atlasId||e.object.name;if(parts.has(id))onSelect(id)}
 return <primitive object={copy} dispose={null} onClick={pick} onPointerOver={(e:ThreeEvent<PointerEvent>)=>{e.stopPropagation();onHover(e.object.userData.atlasId||'')}} onPointerOut={()=>onHover('')}/>;
}
function DetailedPart({part,state,onSelect,findings,onHover,onReady,context=false}:{part:AtlasPart;context?:boolean;state:State;onSelect:(id:string)=>void;findings:Finding[];onHover:(id:string)=>void;onReady?:(id:string)=>void}){
 const {scene}=useGLTF(part.url||'/models/atlas/enhanced/parts/'+part.id+'.glb');
 return <PartScene {...{part,state,onSelect,findings,onHover,onReady,context}} scene={scene}/>;
}
function InspectionPart(props:Parameters<typeof DetailedPart>[0]&{low:boolean}){
 const result=useInspectionAsset(props.part.detailUrl||'/models/atlas/enhanced/parts/'+props.part.id+'.glb',props.low);
 if(result.failed)return <Html center><div className="aa-load" role="status">Detailed mesh unavailable. Overview retained.</div></Html>;
 return result.scene?<PartScene {...props} scene={result.scene}/>:null;
}
function PartScene({part,state,onSelect,findings,onHover,onReady,context=false,scene}:{part:AtlasPart;context?:boolean;scene:import('three').Group;state:State;onSelect:(id:string)=>void;findings:Finding[];onHover:(id:string)=>void;onReady?:(id:string)=>void}){
 const copy=useMemo(()=>{const clone=scene.clone(true);clone.traverse(o=>{if(!(o instanceof Mesh))return;const mat=(Array.isArray(o.material)?o.material[0]:o.material) as MeshStandardMaterial;o.material=mat.clone();configureAnatomyMaterial(o.material);o.userData.atlasId=part.id;o.raycast=function(raycaster,intersections){if(context||!this.visible)return;const hits:typeof intersections=[];Mesh.prototype.raycast.call(this,raycaster,hits);const planes=(this.material as MeshStandardMaterial).clippingPlanes;intersections.push(...hits.filter(hit=>!planes?.some(plane=>plane.distanceToPoint(hit.point)<0)))}});return clone},[scene,part.id,context]);
 const {invalidate}=useThree();
 useEffect(()=>{onReady?.(part.id);return()=>onReady?.('')},[part.id,onReady]);
 useEffect(()=>{copy.position.fromArray(explodedCenter(part,state.explode)).sub(new Vector3(...part.center));copy.traverse(o=>{if(o instanceof Mesh){o.visible=isPartVisible(state,part);appearance(o.material as MeshStandardMaterial,part,state,findings,undefined)}});invalidate()},[copy,state,part,invalidate,findings]);
 useEffect(()=>()=>{copy.traverse(o=>{if(o instanceof Mesh)(o.material as MeshStandardMaterial).dispose()})},[copy]);
 return <primitive object={copy} dispose={null} onPointerOver={(e:ThreeEvent<PointerEvent>)=>{e.stopPropagation();onHover(part.id)}} onPointerOut={()=>onHover('')} onClick={(e:ThreeEvent<MouseEvent>)=>{if(e.delta>5)return;e.stopPropagation();onSelect(part.id)}}/>;
}
function Camera({command,controls}:{command:Command;controls:React.RefObject<OrbitControlsType|null>}){
 const {camera,size,invalidate}=useThree();
 const flight=useRef<{from:Vector3;to:Vector3;fromTarget:Vector3;target:Vector3;elapsed:number}|null>(null);
 useEffect(()=>{const orbit=controls.current;if(!orbit||!(camera instanceof PerspectiveCamera))return;
  const bounds=command.bounds||fullBody,center=new Vector3(...bounds.center),direction=command.direction==='back'?new Vector3(0,0,-1):command.direction==='left'?new Vector3(1,0,0):command.direction==='right'?new Vector3(-1,0,0):new Vector3(0,0,1);
  const orientedSize=command.direction==='left'||command.direction==='right'?[bounds.size[2],bounds.size[1],bounds.size[0]]:bounds.size;
  const to=command.pose?new Vector3(...command.pose.position):center.clone().addScaledVector(direction,fitDistance(orientedSize,size.width/size.height,camera.fov));
  const target=command.pose?new Vector3(...command.pose.target):center;
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){camera.position.copy(to);orbit.target.copy(target);orbit.update();invalidate();return}
  flight.current={from:camera.position.clone(),to,fromTarget:orbit.target.clone(),target,elapsed:0};invalidate();
 },[command,camera,controls,size.width,size.height,invalidate]);
 useEffect(()=>{const orbit=controls.current;if(!orbit)return;const stop=()=>{flight.current=null};orbit.addEventListener('start',stop);return()=>orbit.removeEventListener('start',stop)},[controls]);
 useFrame((_,delta)=>{const f=flight.current,c=controls.current;if(!f||!c||document.hidden)return;f.elapsed+=delta;const t=Math.min(1,f.elapsed/.65),ease=t*t*(3-2*t);camera.position.lerpVectors(f.from,f.to,ease);c.target.lerpVectors(f.fromTarget,f.target,ease);c.update();if(t>=1)flight.current=null;else invalidate()});return null;
}
function AtlasSnapshotBridge({onReady}:{onReady:(fn:()=>void)=>void}){
 const {gl,scene,camera}=useThree();
 useEffect(()=>{
  onReady(()=>{
   gl.render(scene,camera);
   const a=document.createElement('a');
   a.href=gl.domElement.toDataURL('image/png');
   a.download=`vedashield-atlas-${new Date().toISOString().slice(0,19).replace(/[:T]/g,'-')}.png`;
   a.click();
  });
 },[gl,scene,camera,onReady]);
 return null;
}
export default function AnatomyAtlas({report,onExit,exitLabel}:{report?:Report|null;onExit?:()=>void;exitLabel?:string}={}){
 const [hi,setHi]=useState(false),[low,setLow]=useState(()=>efficientDevice({width:window.innerWidth,cores:navigator.hardwareConcurrency,memory:(navigator as Navigator&{deviceMemory?:number}).deviceMemory})),[listOnly,setListOnly]=useState(false);
 const [expandedSystems,setExpandedSystems]=useState<string[]>([]);
 const [renderNotice,setRenderNotice]=useState('');
 const [source,setSource]=useState<'atlas'|'obj'>('atlas'),[infoOpen,setInfoOpen]=useState(true),[sampleMap,setSampleMap]=useState(false);
 const findings:Finding[]=useMemo(()=>sampleMap?sampleEvidence():report?evidenceFromReport(report):[],[sampleMap,report]);
 const [atlas,setAtlas]=useState<AtlasManifest|null>(null),[labels,setLabels]=useState<Labels>({}),[error,setError]=useState(false);
 const [state,setState]=useState<State>(()=>initialAtlasState(low)),[history,setHistory]=useState<{state:State;pose?:Pose}[]>([]);
 const [sidebar,setSidebar]=useState(()=>window.innerWidth>760),[search,setSearch]=useState(''),[transparency,setTransparency]=useState(false);
 const [command,setCommand]=useState<Command>({bounds:fullBody,revision:0}),[direction,setDirection]=useState('front'),[pageSize,setPageSize]=useState(60),[detailReady,setDetailReady]=useState('');
 const returnPose=useRef<Pose|undefined>(undefined);
 const controls=useRef<OrbitControlsType|null>(null),sidebarButton=useRef<HTMLButtonElement>(null),opacityStart=useRef<State|null>(null),snapshotFn=useRef<(()=>void)|null>(null);
 const bindSnapshot=useCallback((fn:()=>void)=>{snapshotFn.current=fn},[]);
 useEffect(()=>{const abort=new AbortController();fetch(source==='obj'?'/models/obj/manifest.json':'/models/atlas/manifest.json',{signal:abort.signal}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(async data=>{if(source==='atlas'){const r=await fetch('/models/atlas/supplement/manifest.json',{signal:abort.signal});if(!r.ok)throw Error();const extra=await r.json();const cr=await fetch('/models/atlas/curves/manifest.json',{signal:abort.signal});if(!cr.ok)throw Error();const curves=await cr.json();data.parts.push(...extra.parts,...curves.parts);for(const p of [...extra.parts,...curves.parts])data.systems[p.system].parts++;}if(source==='atlas'){const index=await fetch('/models/atlas/inspection/index.json',{signal:abort.signal}).then(r=>r.ok?r.json():null).catch(()=>null);if(index)for(const part of data.parts){const detail=index.parts[part.id];if(detail){part.detailUrl=detail.url;part.provenanceRef=index.source;part.materialProfile=part.system}}}setAtlas(data)}).catch(e=>{if(e.name!=='AbortError')setError(true)});fetch('/models/atlas/labels.json',{signal:abort.signal}).then(r=>r.json()).then(data=>setLabels(data.labels)).catch(()=>{});return()=>abort.abort()},[source]);
 useEffect(()=>{function escape(e:KeyboardEvent){if(e.key==='Escape'){setSidebar(false);setTransparency(false);sidebarButton.current?.focus()}}document.addEventListener('keydown',escape);return()=>document.removeEventListener('keydown',escape)},[]);
 useEffect(()=>{const media=window.matchMedia('(max-width:760px)');const adapt=()=>{if(media.matches){setSidebar(false);setInfoOpen(false)}};media.addEventListener('change',adapt);adapt();return()=>media.removeEventListener('change',adapt)},[]);
 const parts=useMemo(()=>new Map(atlas?.parts.map(part=>[part.id,part])||[]),[atlas]);
 const active=parts.get(state.selected.at(-1)||'');
 const filtered=useMemo(()=>{const q=search.trim().toLowerCase();return atlas?.parts.filter(p=>!q||`${p.name} ${p.id} ${labels[p.id]?.latin||''} ${labels[p.id]?.ta2||''}`.toLowerCase().includes(q))||[]},[atlas,search,labels]);
 const visible=atlas?.parts.filter(p=>isPartVisible(state,p)).length||0;
 function hover(id:string){setState(s=>s.hover===id?s:{...s,hover:id})}
 function pose():Pose|undefined{const c=controls.current;return c?{position:c.object.position.toArray() as Pose['position'],target:c.target.toArray() as Pose['target']}:undefined}
 function remember(previous=state){setHistory(h=>[...h.slice(-49),{state:previous,pose:pose()}])}
 function act(action:{type:string;id?:string;system?:string;value?:number}){remember();setState(s=>atlasTransition(s,action))}
 function select(id:string){const p=parts.get(id);if(!p)return;if(!state.selected.length)returnPose.current=pose();act({type:'select',id,system:p.system});setInfoOpen(window.innerWidth>1100);if(window.innerWidth<=1100&&!listOnly)setSidebar(false);setCommand(c=>({bounds:{center:explodedCenter(p,state.explode),size:p.size.map(v=>Math.max(.2,v))},direction,revision:c.revision+1}));}
 function frame(selectedOnly=false,nextDirection=direction){const box=new Box3();const chosen=selectedOnly?state.selected.map(id=>parts.get(id)).filter((p):p is AtlasPart=>!!p):[];for(const p of chosen){const c=new Vector3(...explodedCenter(p,state.explode)),half=new Vector3(...p.size).multiplyScalar(.5);box.expandByPoint(c.clone().sub(half));box.expandByPoint(c.clone().add(half))}setCommand(c=>({bounds:box.isEmpty()?fullBody:{center:box.getCenter(new Vector3()).toArray(),size:box.getSize(new Vector3()).toArray()},direction:nextDirection,revision:c.revision+1}));setDirection(nextDirection)}
 function undo(){const last=history.at(-1);if(!last)return;setState(last.state);setHistory(h=>h.slice(0,-1));if(last.pose)setCommand(c=>({pose:last.pose,revision:c.revision+1}))}
 function reset(){returnPose.current=undefined;remember();setState(source==='obj'?{...initialAtlasState(low),layers:['skeleton','viscera']}:initialAtlasState(low));setSearch('');setSampleMap(false);setInfoOpen(true);setTransparency(false);frame(false,'front')}
 function zoom(factor:number){const c=controls.current;if(!c)return;remember();const offset=c.object.position.clone().sub(c.target).multiplyScalar(factor);offset.clampLength(.08,35);c.object.position.copy(c.target).add(offset);c.update()}
 function finishOpacity(){if(opacityStart.current){remember(opacityStart.current);opacityStart.current=null}}
 function focusRegion(region:string){if(!state.selected.length)returnPose.current=pose();const groupIds=(registry.groups as Record<string,string[]>)[region].filter(id=>parts.has(id));const ids=state.multi?[...new Set([...state.selected,...groupIds])]:groupIds;if(!ids.length)return;remember();const chosen=ids.map(id=>parts.get(id)!);const box=new Box3();for(const p of chosen){const c=new Vector3(...p.center),h=new Vector3(...p.size).multiplyScalar(.5);box.expandByPoint(c.clone().sub(h));box.expandByPoint(c.clone().add(h))}setState(s=>({...s,selected:ids,hidden:s.hidden.filter(id=>!ids.includes(id)),isolated:null,inspectionMode:'context',layers:[...new Set([...s.layers,...chosen.map(p=>p.system)])]}));setInfoOpen(window.innerWidth>1100);if(window.innerWidth<=1100&&!listOnly)setSidebar(false);setCommand(c=>({bounds:{center:box.getCenter(new Vector3()).toArray(),size:box.getSize(new Vector3()).toArray().map(v=>Math.max(.2,v))},direction,revision:c.revision+1}));}
 function regionView(id:string){
  if(!atlas)return;remember();
  if(id==='full'){setState(initialAtlasState(low));setInfoOpen(false);if(window.innerWidth<=1100)setSidebar(false);frame(false,'front');return}
  const chosen=atlas.parts.filter(p=>inRegionalView(p,id)&&p.system!=='surface');
  if(!chosen.length)return;
  const box=new Box3();for(const p of chosen){const c=new Vector3(...p.center),h=new Vector3(...p.size).multiplyScalar(.5);box.expandByPoint(c.clone().sub(h));box.expandByPoint(c.clone().add(h))}
  setState(s=>({...s,region:id,selected:[],hidden:[],isolated:chosen.map(p=>p.id),layers:['skeleton','muscles','joints','vessels','nervous','viscera'],layerOpacity:{},opacity:1,ghost:false,slice:false,explode:0}));
  setInfoOpen(false);if(window.innerWidth<=1100)setSidebar(false);
  setCommand(c=>({bounds:{center:box.getCenter(new Vector3()).toArray(),size:box.getSize(new Vector3()).toArray()},direction:'front',revision:c.revision+1}));setDirection('front');
 }
 const activeRegion=active?regionById[active.id]:null;
 const bodyContext=parts.get('outer-body');
 return <main className={`aa-app ${listOnly?'aa-list-mode':''}`} lang={hi?'hi':'en'}>
  <header className="aa-header"><a href="/" className="aa-brand"><ShieldCheck size={26}/><span>VEDASHIELD<small>ANATOMY STUDIO</small></span></a><button className="aa-language" onClick={()=>setHi(!hi)}>{hi?'English':'हिंदी'}</button><button aria-pressed={low} onClick={()=>setLow(!low)}>{low?'Detail: efficient':'Detail: high'}</button><button aria-pressed={listOnly} onClick={()=>{setListOnly(!listOnly);setSidebar(true)}}>{listOnly?'3D view':'List view'}</button><label className="aa-source-select">Asset source<select aria-label="Anatomy asset source" value={source} onChange={e=>{const next=e.target.value as 'obj'|'atlas';setSource(next);setAtlas(null);setError(false);setHistory([]);setSearch('');setState(next==='obj'?{...initialAtlasState(low),layers:['skeleton','viscera']}:initialAtlasState(low));frame(false,'front')}}><option value="atlas">Z-Anatomy · material detail</option><option value="obj">Local BodyParts3D · original OBJ</option></select></label><a className="aa-workspace" href="/" onClick={e=>{if(onExit){e.preventDefault();onExit()}}}><ArrowLeft size={15}/> {onExit?(exitLabel||'Exploded studio'):'Workspace'}</a></header>
  {renderNotice&&<div className="aa-render-notice" role="status">{renderNotice}<button aria-label="Dismiss rendering notice" onClick={()=>setRenderNotice('')}>×</button></div>}
  <section className={`aa-stage ${sidebar?'aa-sidebar-open':''} ${active&&infoOpen?'aa-info-open':''}`} aria-label="Interactive anatomical viewer">
   <div className="aa-viewport">{!listOnly&&<CanvasBoundary><Canvas dpr={low?1:[1,1.5]} performance={{min:.5}} frameloop="demand" camera={{position:[0,0,9],fov:37,near:.005,far:100}} gl={{antialias:!low,alpha:false,preserveDrawingBuffer:true,localClippingEnabled:true}} fallback={<div className="aa-webgl-error">WebGL unavailable. Browse the structure tree using Contents.</div>}>
    <color attach="background" args={['#06131f']}/><AnatomyLighting/>
    {state.layers.map(system=><ModelBoundary key={source+system} name={systems[system].name} url={`/models/atlas/web/${system}.glb`}><Suspense fallback={null}>{source==='obj'&&atlas?<ObjLayer system={system} atlas={atlas} state={state} onSelect={select}/>:<AnatomyLayer system={system} parts={parts} state={state} onSelect={select} findings={findings} low={low} onHover={hover} detailedId={active?.id===detailReady?detailReady:undefined}/>}</Suspense></ModelBoundary>)}
    {source==='atlas'&&state.holographic&&!state.isolated&&!state.layers.includes('surface')&&bodyContext&&<ModelBoundary name="Body context" url={bodyContext.url}><Suspense fallback={null}><DetailedPart context part={bodyContext} state={{...state,layers:['surface'],selected:[],hover:'',layerOpacity:{surface:.055},isolated:null,explode:0,ghost:false}} onSelect={()=>{}} findings={[]} onHover={()=>{}}/></Suspense></ModelBoundary>}
    {source==='atlas'&&atlas?.parts.filter(p=>p.url&&isPartVisible(state,p)).map(p=><ModelBoundary key={p.id} name={p.name} url={p.url}><Suspense fallback={null}><DetailedPart part={p} state={state} onSelect={select} findings={findings} onHover={hover}/></Suspense></ModelBoundary>)}
    {source==='atlas'&&['vessels','nervous'].filter(system=>state.layers.includes(system)).map(system=><ModelBoundary key={'curves'+system} name={systems[system].name+' branches'} url={`/models/atlas/curves/${system}.glb`}><Suspense fallback={null}><AnatomyLayer system={system} bundle="curves" parts={parts} state={state} onSelect={select} findings={findings} low={low} onHover={hover} detailedId={active?.id===detailReady?detailReady:undefined}/></Suspense></ModelBoundary>)}
    {source==='atlas'&&active&&!active.url&&state.selected.length===1&&!(active as AtlasPart&{bundle?:string}).bundle&&<ModelBoundary key={'detail'+active.id} name={active.name} url={'/models/atlas/enhanced/parts/'+active.id+'.glb'}><Suspense fallback={null}><InspectionPart low={low} part={active} state={state} onSelect={select} findings={findings} onHover={hover} onReady={setDetailReady}/></Suspense></ModelBoundary>}
    {false&&state.pins.map(id=>{const p=parts.get(id);return p&&isPartVisible(state,p)?<Html key={id} position={explodedCenter(p,state.explode) as [number,number,number]} center zIndexRange={[20,0]}><button className="aa-pin" onClick={()=>select(id)} aria-label={`Select pinned ${p.name}`}><Pin size={12}/>{p.name}</button></Html>:null})}
    <AtlasCallouts parts={parts} state={state} onSelect={select} regionById={regionById}/><AtlasPerformance onConstrained={()=>{setLow(true);setRenderNotice('Efficient quality enabled after slow active frames.')}} onLost={()=>{setListOnly(true);setSidebar(true);setRenderNotice('Graphics context lost. Structure navigation remains available; choose 3D view to retry.')}}/><Loading/><OrbitControls ref={controls} makeDefault enableDamping dampingFactor={.09} enablePan minDistance={.08} maxDistance={35}/><Camera command={command} controls={controls}/><AtlasSnapshotBridge onReady={bindSnapshot}/>
   </Canvas></CanvasBoundary>}</div>
   <div className="aa-overlay">
    <button ref={sidebarButton} className="aa-contents-toggle aa-panel" aria-controls="aa-contents" aria-expanded={sidebar} onClick={()=>setSidebar(!sidebar)}><Menu size={18}/> Contents <span>{atlas?.parts.length.toLocaleString()||'…'}</span></button>
    {sidebar&&<aside id="aa-contents" className="aa-sidebar aa-panel"><div className="aa-sidebar-heading"><div><span className="aa-kicker">EXPLORE</span><h1>Body systems</h1></div><button aria-label="Close contents" onClick={()=>{setSidebar(false);sidebarButton.current?.focus()}}><X size={18}/></button></div>
     <label className="aa-search"><Search size={17}/><input aria-label="Search all anatomical structures" value={search} placeholder="Find a structure or Latin name" onChange={e=>{setSearch(e.target.value);setPageSize(60)}}/>{search&&<button aria-label="Clear search" onClick={()=>setSearch('')}><X size={14}/></button>}</label>
     <button className="aa-fascia" aria-pressed={state.fascia} onClick={()=>act({type:'fascia'})}><Layers size={14}/>{state.fascia?'Fascia visible':'Fascia peeled back'}<span>{state.fascia?'On':'Off'}</span></button>
     <button className="aa-fascia" aria-pressed={sampleMap} onClick={()=>{setSampleMap(!sampleMap);setState(s=>({...s,isolated:null,layers:[...new Set([...s.layers,'viscera','vessels'])]}))}}>Sample findings <span>{sampleMap?'On · synthetic':'Off'}</span></button><div className="aa-tree-heading"><span>{search?`${filtered.length} matches`:'CONTENTS / LAYERS'}</span><Layers size={14}/></div>
     <div className="aa-tree"><div className="aa-presets" aria-label="Explore by system">{[['Skeleton','skeleton'],['Muscles','muscles'],['Organs','viscera'],['Cardiovascular','vessels'],['Nervous','nervous']].map(([name,layer])=><button key={layer} onClick={()=>{remember();setState(s=>({...s,layers:[layer],isolated:null,selected:[],hidden:[],layerOpacity:{}}));frame(false,'front')}}>{name}</button>)}</div><div className="aa-organ-grid" aria-label="Major organs">{Object.entries(regions).map(([id,r])=><button key={id} data-region={id} aria-pressed={!!state.selected.length&&state.selected.every(p=>regionById[p]===id)} onClick={()=>focusRegion(id)}><img src={`/models/atlas/thumbnails/${id}.png`} alt="" loading="lazy" onError={e=>{e.currentTarget.style.display='none'}}/><span>{hi?r.hi:r.en}</span><small>{hi?r.systemHi:r.system}</small></button>)}</div><div className="aa-report-map"><strong>{sampleMap?'Synthetic report · fictional values':report?.title||'Reviewed report findings'}</strong>{findings.map(f=><button key={f.id} onClick={()=>{const region=Object.keys(regions).find(r=>mappedFindings([f],r).length);if(region)focusRegion(region)}}>{f.name} · {f.value} {f.unit}</button>)}{!findings.length&&<p>No report attached. Use synthetic examples or open the atlas from a reviewed workspace report.</p>}</div>{error&&<p role="alert">The anatomy index could not load. <button onClick={()=>location.reload()}>Reload</button></p>}{!atlas&&!error&&<p role="status">Loading anatomy index…</p>}
      {search?<><div className="aa-results">{filtered.slice(0,pageSize).map(p=><button key={p.id} aria-pressed={state.selected.includes(p.id)} onClick={()=>select(p.id)}><span>{p.name}<small>{systems[p.system].name}</small></span>{state.selected.includes(p.id)&&<Check size={14}/>}</button>)}</div>{!filtered.length&&<p className="aa-empty">No matching structures. Try “femur” or “biceps”.</p>}{filtered.length>pageSize&&<button className="aa-more" onClick={()=>setPageSize(n=>n+60)}>Show more results</button>}</>:layerKeys.map(key=><details key={key} className="aa-system" onToggle={e=>{const open=e.currentTarget.open;setExpandedSystems(s=>open?[...new Set([...s,key])]:s.filter(k=>k!==key))}}><summary><ChevronRight className="aa-chevron" size={15}/><i style={{background:materialColor({name:'',system:key} as AtlasPart)}}/><span>{hi?systems[key].hi:systems[key].name}<small>{atlas?.systems[key]?.parts||0} structures</small></span><button aria-label={`Toggle ${systems[key].name} layer`} aria-pressed={state.layers.includes(key)} onClick={e=>{e.preventDefault();act({type:'layer',id:key})}}>{state.layers.includes(key)?<Check size={16}/>:<Plus size={16}/>}</button></summary><div className="aa-results">{expandedSystems.includes(key)&&atlas?.parts.filter(p=>p.system===key).map(p=><button key={p.id} aria-pressed={state.selected.includes(p.id)} onClick={()=>select(p.id)}><span>{p.name}</span>{state.hidden.includes(p.id)?<EyeOff size={13}/>:state.selected.includes(p.id)?<Check size={13}/>:null}</button>)}</div></details>)}
     </div><div className="aa-sidebar-foot"><span className="aa-status-dot"/>{visible.toLocaleString()} visible structures <span>{state.hidden.length} hidden</span></div>
    </aside>}
    <div className="aa-selection aa-panel" aria-live="polite"><div className="aa-selection-symbol"><MousePointer2 size={20}/></div><div><span className="aa-kicker">{active?`${systems[active.system].name.toUpperCase()} · ${state.selected.length} SELECTED`:'INTERACTIVE 3D ATLAS'}</span><h2>{active?(hi&&activeRegion?(regions as Record<string,{hi:string}>)[activeRegion]?.hi+' · '+active.name:active.name):(state.region?(regionalViews.find(v=>v.id===state.region)?.[hi?'hi':'name']||'Regional anatomy'):(hi?'मानव शरीर का अन्वेषण करें':'The human body, layer by layer.'))}</h2><p>{active?<><em>{labels[active.id]?.latin||active.name}</em><span className="aa-formal-label">{labels[active.id]?'Latin · TA2':'Clinical source name'}</span></>:'Select a structure to discover its name and explore its anatomy.'}</p></div>{active&&<button className="aa-open-details" aria-expanded={infoOpen} onClick={()=>setInfoOpen(!infoOpen)}>{hi?'जानकारी':'Details'}</button>}</div>
    {active&&<div className="aa-inspection aa-panel" aria-label="Organ inspection"><div role="group" aria-label="Inspection mode"><button aria-pressed={!state.isolated} onClick={()=>act({type:'inspection',id:'context'})}>In context</button><button aria-pressed={!!state.isolated} onClick={()=>act({type:'inspection',id:'isolated'})}>Isolated</button><button disabled={!active.internalDetailIds?.length} title="No verified internal-detail asset is available for this structure">Internal detail</button><button onClick={()=>{remember();setState(s=>({...s,selected:[],isolated:null,inspectionMode:'context'}));setInfoOpen(false);setCommand(c=>returnPose.current?{pose:returnPose.current,revision:c.revision+1}:{bounds:fullBody,revision:c.revision+1});returnPose.current=undefined}}>Return to body</button></div><small>{detailReady===active.id?'Source detail loaded':'Source anatomy'} · Internal views require modeled structures</small></div>}
    {active&&infoOpen&&<AnatomyInsights key={active.id+sampleMap} part={active} findings={findings} hi={hi} region={activeRegion||undefined} timeline={[]} onClose={()=>setInfoOpen(false)} onFocus={()=>frame(true)} detailed={active.id===detailReady}/>}
    <div className="aa-render-modes aa-panel" role="group" aria-label="Rendering modes">
     {source==='atlas'&&<button aria-pressed={!!state.holographic} onClick={()=>act({type:'holographic'})}>Hologram</button>}
     {source==='atlas'&&<button aria-pressed={!!state.explode} onClick={()=>{act({type:'explode'});setCommand(c=>({bounds:state.explode?fullBody:{...fullBody,size:[4.5,5,3]},revision:c.revision+1}))}}>Explode</button>}
     <button aria-pressed={!!state.labelsVisible} onClick={()=>act({type:'labels'})}>Labels</button>
     <button aria-pressed={!!state.ghost} onClick={()=>act({type:'ghost'})}>Ghost</button>
     <button aria-pressed={!!state.wireframe} onClick={()=>act({type:'wireframe'})}>Wireframe</button>
     <button aria-pressed={!!state.slice} onClick={()=>act({type:'slice'})}>Slice</button>
    </div>
    {state.slice&&<label className="aa-slice-control aa-panel">Section plane<select aria-label="Section plane" value={state.sliceAxis||'axial'} onChange={e=>act({type:'sliceAxis',id:e.target.value})}><option value="axial">Axial · horizontal</option><option value="sagittal">Sagittal · left/right</option><option value="coronal">Coronal · front/back</option></select><input aria-label="Slice height" type="range" min="-2.5" max="2.5" step=".01" value={state.slicePosition??0} onPointerDown={()=>{opacityStart.current=state}} onChange={e=>{if(!opacityStart.current)opacityStart.current=state;setState(s=>({...s,slicePosition:+e.target.value}))}} onPointerUp={finishOpacity} onKeyUp={finishOpacity} onBlur={finishOpacity}/><small>Clipped surface · no tissue cross-section</small></label>}
    {!!state.explode&&<div className="aa-explode-note" role="status">Exploded illustration · positions displaced for learning</div>}
    <div className="aa-region-strip aa-panel" role="group" aria-label="Regional anatomy views">{regionalViews.map(v=><button key={v.id} aria-pressed={state.region===v.id||(v.id==='full'&&!state.region&&!state.isolated)} onClick={()=>regionView(v.id)}>{hi?v.hi:v.name}</button>)}</div>
    <nav className="aa-toolbar aa-panel" aria-label="Anatomy actions">
     <button disabled={!state.selected.length} aria-pressed={!!state.selected.length&&state.selected.every(id=>state.pins.includes(id))} onClick={()=>act({type:'pin'})}><Pin/><span>Pins</span></button>
     <button aria-expanded={transparency} aria-controls="aa-transparency" onClick={()=>setTransparency(!transparency)}><SlidersHorizontal/><span>Opacity</span></button>
     <button onClick={()=>{remember();frame(!!state.selected.length)}}><Crosshair/><span>Center</span></button>
     <button disabled={!state.selected.length&&!state.isolated} aria-pressed={!!state.isolated} onClick={()=>{act({type:'isolate'});frame(!state.isolated)}}><Scan/><span>Isolate</span></button>
     <button aria-pressed={state.multi} onClick={()=>act({type:'multi'})}><MousePointer2/><span>Multi-select</span></button>
     <button disabled={!state.selected.length} onClick={()=>act({type:'hide'})}><EyeOff/><span>Hide</span></button><div className="aa-tool-divider"/>
     <button disabled={!history.length} onClick={undo}><Undo2/><span>Undo</span></button><button onClick={reset}><RotateCcw/><span>Reset</span></button><button onClick={()=>snapshotFn.current?.()}><CameraIcon/><span>Snapshot</span></button>
    </nav>
    {transparency&&<div id="aa-transparency" className="aa-transparency aa-panel"><div><strong>Layer opacity</strong><button aria-label="Close opacity" onClick={()=>setTransparency(false)}><X size={16}/></button></div><p>Outer layers fade; selected and report-linked structures remain clear.</p>{layerKeys.map(layer=><label key={layer}>{hi?systems[layer].hi:systems[layer].name}<input type="range" aria-label={systems[layer].name+' opacity'} min="8" max="100" onPointerDown={()=>{opacityStart.current=state}} onPointerUp={finishOpacity} onKeyUp={finishOpacity} onBlur={finishOpacity} value={Math.round((state.layerOpacity?.[layer]??state.opacity)*100)} onChange={e=>{if(!opacityStart.current)opacityStart.current=state;setState(s=>({...s,layerOpacity:{...s.layerOpacity,[layer]:Number(e.target.value)/100}}))}}/></label>)}<label><input aria-label="Layer opacity" type="range" min="8" max="100" value={Math.round(state.opacity*100)} onPointerDown={()=>{opacityStart.current=state}} onChange={e=>{if(!opacityStart.current)opacityStart.current=state;setState(s=>({...s,layerOpacity:{},opacity:Number(e.target.value)/100}))}} onPointerUp={finishOpacity} onPointerCancel={finishOpacity} onKeyUp={finishOpacity} onBlur={finishOpacity}/><output>{Math.round(state.opacity*100)}%</output></label></div>}
    <div className="aa-bottom"><div className="aa-orientation aa-panel" role="group" aria-label="Camera orientation">{['front','back','left','right'].map(d=><button key={d} aria-pressed={direction===d} onClick={()=>{remember();frame(!!state.isolated,d)}}>{d}</button>)}</div><div className="aa-zoom aa-panel"><button aria-label="Zoom out" onClick={()=>zoom(1.2)}><Minus size={17}/></button><span>ZOOM</span><button aria-label="Zoom in" onClick={()=>zoom(.8)}><Plus size={17}/></button></div></div>
    {state.hover&&<div className="aa-hover-label" role="status">{parts.get(state.hover)?.name}</div>}<div className="aa-canvas-hint">Drag to rotate <b>·</b> Scroll to zoom <b>·</b> Right-drag / two fingers to pan{state.multi&&<strong>Multi-select enabled</strong>}</div>
   </div>
  </section>
  <div className="aa-legend" aria-label="Highlight legend">{Object.entries(stateLabels).map(([key,label])=><span key={key}><i style={{background:stateColors[key as keyof typeof stateColors]||'#8a9297'}}/>{label}</span>)}<b>{hi?'हाइलाइट संबंधित क्षेत्र दर्शाता है, बीमारी या क्षति नहीं।':'Highlights show related areas, not damage or a diagnosis.'}</b></div><footer className="aa-footer"><span><span className="aa-status-dot"/> Educational reference <span className="aa-footer-detail">· Simplified atlas; some source structures excluded</span></span><a href={source==='obj'?'/models/obj/ATTRIBUTION.md':'/models/atlas/ATTRIBUTION.md'} target="_blank" rel="noreferrer">Asset sources & licenses ↗</a></footer>
 </main>;
}
