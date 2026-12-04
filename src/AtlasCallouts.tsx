import {Html} from '@react-three/drei';
import {explodedCenter} from './atlas-rendering.js';
import {isPartVisible} from './atlas-view-state.js';
import type {AtlasPart} from './atlas';
import type {State} from './AnatomyAtlas';

export default function AtlasCallouts({
 parts,
 state,
 onSelect,
 regionById
}:{
 parts:Map<string,AtlasPart>;
 state:State;
 onSelect:(id:string)=>void;
 regionById:Record<string,string|null>;
}){
 if(!state.labelsVisible&&!state.pins.length)return null;

 const ids=state.labelsVisible
  ?[...new Set([...state.pins,...state.selected.slice(0,6)])]
  :state.pins;

 return <>
  {ids.map(id=>{
   const part=parts.get(id);
   if(!part||!isPartVisible(state,part))return null;
   const pos=explodedCenter(part,state.explode) as [number,number,number];
   const region=regionById[id];
   return <Html key={id} position={pos} center zIndexRange={[20,0]}>
    <button
     type="button"
     className="aa-pin"
     onClick={e=>{e.stopPropagation();onSelect(id)}}
     aria-label={`Select ${part.name}`}
    >
     <span className="aa-pin-dot"/>
     <span>{part.name}{region?` · ${region}`:''}</span>
    </button>
   </Html>;
  })}
 </>;
}
