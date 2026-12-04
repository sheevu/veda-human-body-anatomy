import {useMemo,useState} from 'react';
import {CartesianGrid,Line,LineChart,ResponsiveContainer,Tooltip,XAxis,YAxis} from 'recharts';
import {TrendingUp} from 'lucide-react';
import {comparableTimeline,evidenceFromReport} from './health-evidence.js';
import type {Report} from './types';

export default function HealthTrends({reports,hi}:{reports:Report[];hi:boolean}){
 const findings=useMemo(()=>reports.flatMap(r=>evidenceFromReport(r)),[reports]);
 const markers=useMemo(()=>{
  const seen=new Map<string,{name:string;unit:string;count:number}>();
  for(const f of findings){
   if(!f.verified||!f.unit||!Number.isFinite(Number(f.value)))continue;
   const key=`${f.name.toLowerCase()}::${f.unit}`;
   const cur=seen.get(key);
   seen.set(key,{name:f.name,unit:f.unit,count:(cur?.count||0)+1});
  }
  return [...seen.values()].filter(m=>m.count>=1);
 },[findings]);

 const [selectedKey,setSelectedKey]=useState('');
 const activeMarker=markers.find(m=>`${m.name}::${m.unit}`===selectedKey)||markers[0];

 const data=useMemo(()=>{
  if(!activeMarker)return [];
  return comparableTimeline(findings,activeMarker.name,activeMarker.unit).map((pt:{date:string;value:string;unit:string;range:string})=>({
   date:pt.date,
   value:Number(pt.value),
   unit:pt.unit,
   range:pt.range
  }));
 },[findings,activeMarker]);

 if(!markers.length)return null;

 return <section className="card" style={{marginBottom:22}} aria-label={hi?'स्वास्थ्य इतिहास ग्राफ':'Health history trends'}>
  <div className="section-head">
   <div>
    <span className="eyebrow"><TrendingUp size={13}/>{hi?'समय के साथ रुझान':'LONGITUDINAL TRENDS'}</span>
    <h2>{hi?'सत्यापित लैब इतिहास':'Verified lab history'}</h2>
   </div>
   <select
    aria-label={hi?'जांच चुनें':'Select lab marker'}
    value={activeMarker?`${activeMarker.name}::${activeMarker.unit}`:''}
    onChange={e=>setSelectedKey(e.target.value)}
    style={{width:'auto',minWidth:180,margin:0}}
   >
    {markers.map(m=><option key={`${m.name}::${m.unit}`} value={`${m.name}::${m.unit}`}>{m.name} ({m.unit})</option>)}
   </select>
  </div>
  {data.length<2?(
   <p className="muted" style={{fontSize:12}}>
    {hi?'रुझान ग्राफ देखने के लिए एक ही जांच और इकाई वाले कम से कम दो सत्यापित रिकॉर्ड जोड़ें।':'Add at least two verified reports with the same test name and unit to view a longitudinal trend chart.'}
   </p>
  ):(
   <div style={{width:'100%',height:220}}>
    <ResponsiveContainer width="100%" height="100%">
     <LineChart data={data} margin={{top:10,right:16,left:0,bottom:4}}>
      <CartesianGrid strokeDasharray="3 3" stroke="#e4ebe3"/>
      <XAxis dataKey="date" tick={{fontSize:11,fill:'#6c8071'}}/>
      <YAxis tick={{fontSize:11,fill:'#6c8071'}} width={44}/>
      <Tooltip formatter={(val)=>[`${val} ${activeMarker?.unit||''}`,activeMarker?.name||'Value']}/>
      <Line type="monotone" dataKey="value" stroke="#257860" strokeWidth={2.5} dot={{r:4,fill:'#257860'}} activeDot={{r:6}}/>
     </LineChart>
    </ResponsiveContainer>
   </div>
  )}
 </section>;
}
