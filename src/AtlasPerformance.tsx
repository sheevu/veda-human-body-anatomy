import {useEffect,useRef} from 'react';
import {useFrame,useThree} from '@react-three/fiber';

/** Samples active frames only; demand-rendered idle time is not an FPS measurement. */
export default function AtlasPerformance({onConstrained,onLost}:{onConstrained:()=>void;onLost:()=>void}) {
 const {gl}=useThree();
 const sample=useRef({frames:0,seconds:0,reported:false});
 const callbacks=useRef({onConstrained,onLost});callbacks.current={onConstrained,onLost};
 useEffect(()=>{
  const lost=(event:Event)=>{event.preventDefault();callbacks.current.onLost()};
  gl.domElement.addEventListener('webglcontextlost',lost);
  return()=>gl.domElement.removeEventListener('webglcontextlost',lost);
 },[gl]);
 useFrame((_,delta)=>{
  gl.domElement.dataset.drawCalls=String(gl.info.render.calls);
  gl.domElement.dataset.triangles=String(gl.info.render.triangles);
  gl.domElement.dataset.pixelRatio=String(gl.getPixelRatio());
  const s=sample.current;if(delta>.2||delta<=0||s.reported)return;
  s.frames++;s.seconds+=delta;
  if(s.frames===90){if(s.seconds/s.frames>1/28){s.reported=true;callbacks.current.onConstrained()}else{s.frames=0;s.seconds=0}}
 });
 return null;
}
