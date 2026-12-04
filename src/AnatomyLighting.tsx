export default function AnatomyLighting(){
 return <>
  <fog attach="fog" args={['#06131f',10,32]}/>
  <ambientLight intensity={1.15}/>
  <hemisphereLight args={['#e6f6ff','#1a2c3d',1.2]}/>
  <directionalLight position={[3,5,6]} color="#fff6eb" intensity={2.4}/>
  <directionalLight position={[0,1,6]} color="#e0f2fe" intensity={1.5}/>
  <directionalLight position={[-4,2,3]} color="#93d5f5" intensity={1.1}/>
  <directionalLight position={[1,3,-4]} color="#38bdf8" intensity={1.9}/>
 </>;
}
