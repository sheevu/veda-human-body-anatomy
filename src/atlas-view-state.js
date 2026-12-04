export const initialAtlasState = (efficient = false) => ({ selected: [], hidden: [], layers: ['skeleton', 'viscera'], isolated: null, opacity: 1, layerOpacity: {surface:.18,muscles:.3,skeleton:.3}, pins: [], multi: false, fascia: false, ghost:false, wireframe:false, slice:false, slicePosition:0, sliceAxis:"axial", holographic:true, explode:0, inspectionMode:'context', contextOpacity:.12, labelsVisible:true });
export function atlasTransition(state, action) {
  switch (action.type) {
    case 'inspection': return {...state,inspectionMode:action.id==='isolated'?'isolated':'context',isolated:action.id==='isolated'?[...state.selected]:null};
    case 'labels': return {...state,labelsVisible:!state.labelsVisible};
    case 'holographic': return {...state,holographic:!state.holographic};
    case 'explode': return {...state,explode:state.explode?0:.55};
    case 'sliceAxis': return {...state,sliceAxis:['axial','sagittal','coronal'].includes(action.id)?action.id:'axial'};
    case 'ghost': return {...state,ghost:!state.ghost};
    case 'wireframe': return {...state,wireframe:!state.wireframe};
    case 'slice': return {...state,slice:!state.slice};
    case 'slicePosition': return {...state,slicePosition:Math.max(-2.5,Math.min(2.5,action.value))};
    case 'select': {
      const selected = state.multi ? (state.selected.includes(action.id) ? state.selected.filter(id => id !== action.id) : [...state.selected, action.id]) : [action.id];
      return { ...state, selected, hidden: state.hidden.filter(id => id !== action.id), layers: [...new Set([...state.layers, action.system])], isolated: state.isolated ? [...new Set([...state.isolated, action.id])] : null };
    }
    case 'layer': return { ...state, layers: state.layers.includes(action.id) ? state.layers.filter(id => id !== action.id) : [...state.layers, action.id] };
    case 'hide': return { ...state, hidden: [...new Set([...state.hidden, ...state.selected])], selected: [] };
    case 'isolate': return { ...state, isolated: state.isolated ? null : state.selected.length ? [...state.selected] : null };
    case 'opacity': return { ...state, opacity: Math.max(.08, Math.min(1, action.value)) };
    case 'multi': return { ...state, multi: !state.multi };
    case 'fascia': return { ...state, fascia: !state.fascia };
    case 'pin': return { ...state, pins: state.selected.every(id => state.pins.includes(id)) ? state.pins.filter(id => !state.selected.includes(id)) : [...new Set([...state.pins, ...state.selected])] };
    case 'reset': return initialAtlasState();
    default: return state;
  }
}
export function isPartVisible(state, part) {
  const covering = /fascia/i.test(part.name || '');
  return state.layers.includes(part.system) && !state.hidden.includes(part.id) && (!state.isolated || state.isolated.includes(part.id)) && (!covering || state.fascia || state.selected.includes(part.id) || state.pins.includes(part.id));
}
