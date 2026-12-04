import { Color, Plane, Vector3 } from 'three';

export const sectionAxes = { axial: [0,-1,0], sagittal: [-1,0,0], coronal: [0,0,-1] };
export function sectionPlane(state) {
  return new Plane(new Vector3(...(sectionAxes[state.sliceAxis] || sectionAxes.axial)), state.slicePosition || 0);
}
// Display-space displacement only. Source geometry and anatomical metadata stay intact.
export function explodedCenter(part, amount=0) {
  const [x,y,z]=part.center;
  const length=Math.hypot(x,z);
  return [x+(length ? x/length : 0)*amount,y,z+(length ? z/length : 1)*amount];
}
export function efficientDevice({width=1200,cores=8,memory=8}={}) {
  return width<=760 || cores<=4 || memory<=4;
}
export function configureAnatomyMaterial(material) {
  material.userData.rim={value:0};
  material.userData.sss={value:0};
  material.onBeforeCompile=shader=>{
    shader.uniforms.anatomyRim=material.userData.rim;
    shader.uniforms.anatomySSS=material.userData.sss;
    shader.fragmentShader='uniform float anatomyRim;\nuniform float anatomySSS;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
      `vec3 nrm = normalize(normal);
       vec3 viewDir = normalize(vViewPosition);
       float rim = pow(1.0 - abs(dot(nrm, viewDir)), 3.0);
       float wrap = clamp(0.5 + 0.5 * dot(nrm, vec3(0.35, 0.75, 0.55)), 0.0, 1.0);
       outgoingLight += vec3(0.12, 0.72, 0.86) * rim * anatomyRim;
       outgoingLight += vec3(0.42, 0.14, 0.12) * pow(wrap, 2.0) * anatomySSS;
       #include <opaque_fragment>`);
  };
  material.customProgramCacheKey=()=> 'veda-rim-sss-v2';
}
export function applyRenderStyle(material,part,state) {
  const profile=tissueProfile(part,material.name);
  const transparent=material.opacity<1;
  const clipping=state.slice?[sectionPlane(state)]:[];
  const changed=material.transparent!==transparent || !!material.wireframe!==!!state.wireframe || (material.clippingPlanes?.length||0)!==clipping.length;
  material.transparent=transparent;
  material.depthWrite=!transparent;
  material.wireframe=!!state.wireframe;
  material.clippingPlanes=clipping;
  material.roughness=profile.roughness;material.envMapIntensity=.65;
  material.metalness=0;
  if('clearcoat' in material){
    material.clearcoat=profile.clearcoat||0;
    material.clearcoatRoughness=profile.clearcoatRoughness??0.28;
  }
  if('sheen' in material){
    material.sheen=profile.sheen||0;
    material.sheenRoughness=0.65;
  }
  if(state.holographic&&part.system==='surface')material.color.copy(new Color('#49dbea'));
  if(material.userData.rim)material.userData.rim.value=state.holographic?.42:0;
  if(material.userData.sss)material.userData.sss.value=state.wireframe?0:(profile.sss||0);
  if(changed)material.needsUpdate=true;
}

// Illustrative material palette: anatomical identity comes from the source mesh, not color.
export function tissueProfile(part, materialName='') {
 const n=(part.name+' '+materialName).toLowerCase();
 if(/tendon|ligament|fascia|aponeurosis/.test(n))return {key:'connective',color:'#d9d2b7',roughness:.68,clearcoat:.08,sheen:.35,sss:.06};
 if(/liver/.test(n))return {key:'liver',color:'#8c4037',roughness:.34,clearcoat:.42,clearcoatRoughness:.22,sss:.22};
 if(/lung/.test(n))return {key:'lung',color:'#c78e9f',roughness:.56,clearcoat:.18,clearcoatRoughness:.35,sss:.24};
 if(/kidney/.test(n))return {key:'kidney',color:'#944d51',roughness:.36,clearcoat:.38,clearcoatRoughness:.24,sss:.2};
 if(/brain|cerebr|cerebell/.test(n))return {key:'brain',color:'#bba2b3',roughness:.52,clearcoat:.24,clearcoatRoughness:.32,sss:.18};
 if(/pancrea/.test(n))return {key:'pancreas',color:'#d0a878',roughness:.54,clearcoat:.22,clearcoatRoughness:.3,sss:.16};
 if(/stomach|intestin|colon|duoden|jejun|ileum/.test(n))return {key:'digestive',color:'#cf9690',roughness:.42,clearcoat:.34,clearcoatRoughness:.26,sss:.22};
 if(/heart|atrium|ventric|myocard/.test(n))return {key:'heart',color:'#b55f6a',roughness:.36,clearcoat:.45,clearcoatRoughness:.2,sss:.26};
 if(/vein|venous/.test(n))return {key:'vein',color:'#3b77ad',roughness:.44,clearcoat:.28,clearcoatRoughness:.28,sss:.12};
 if(part.system==='vessels')return {key:'artery',color:'#c35c64',roughness:.42,clearcoat:.3,clearcoatRoughness:.26,sss:.16};
 return ({
  skeleton:{key:'bone',color:'#e0d7bd',roughness:.74,clearcoat:.06,sheen:0,sss:.05},
  muscles:{key:'muscle',color:'#ab635b',roughness:.56,clearcoat:.12,sheen:.28,sss:.16},
  nervous:{key:'nerve',color:'#d9bd79',roughness:.6,clearcoat:.14,sheen:.12,sss:.1},
  lymphatic:{key:'lymph',color:'#77b68e',roughness:.5,clearcoat:.22,sheen:.1,sss:.14},
  surface:{key:'surface',color:'#49dbea',roughness:.26,clearcoat:.55,clearcoatRoughness:.15,sss:.04}
 })[part.system]||{key:'tissue',color:'#bb828b',roughness:.48,clearcoat:.22,sheen:.1,sss:.14};
}
