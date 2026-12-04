import {useState} from 'react';
import {BookOpen,Pill,Search,ShieldAlert} from 'lucide-react';
import {api} from './api';

interface SaltEntry{
 brands:string[];
 salt:string;
 classLabel:string;
 alternatives:string[];
 note:string;
}

const SALT_REFERENCE:SaltEntry[]=[
 {
  brands:['dolo','dolo 650','crocin','calpol','pacimol'],
  salt:'Paracetamol (Acetaminophen)',
  classLabel:'Analgesic / Antipyretic',
  alternatives:['Paracetamol IP 500mg / 650mg (Generic)','Calpol','Crocin Advance'],
  note:'Avoid exceeding recommended daily limits; check combination cold/flu medicines for duplicate paracetamol.'
 },
 {
  brands:['glycomet','glucophage','metformin','obimet'],
  salt:'Metformin Hydrochloride',
  classLabel:'Biguanide (Blood glucose)',
  alternatives:['Metformin IP 500mg / 850mg (Generic)','Glycomet SR','Gluformin'],
  note:'Extended-release (SR/XR) vs immediate-release formulations differ; confirm exact release type with your pharmacist.'
 },
 {
  brands:['atorva','lipitor','atorvastatin','tonact'],
  salt:'Atorvastatin Calcium',
  classLabel:'Statin (Lipid-lowering)',
  alternatives:['Atorvastatin IP 10mg / 20mg (Generic)','Atorlip','Storvas'],
  note:'Usually taken consistently as prescribed; report unexplained muscle pain to your clinician.'
 },
 {
  brands:['pan 40','pan d','pantop','pantoprazole','pantocid'],
  salt:'Pantoprazole Sodium',
  classLabel:'Proton Pump Inhibitor (PPI)',
  alternatives:['Pantoprazole IP 40mg (Generic)','Pantocid','Nupenta'],
  note:'Combination products (e.g. Pan-D) also contain Domperidone; verify whether plain or combination salt was prescribed.'
 },
 {
  brands:['amlong','amlodipine','stamlo','norvasc'],
  salt:'Amlodipine Besylate',
  classLabel:'Calcium Channel Blocker',
  alternatives:['Amlodipine IP 5mg (Generic)','Stamlo','Amlopres'],
  note:'Do not stop blood pressure medicines abruptly without medical guidance.'
 },
 {
  brands:['thyronorm','eltroxin','levothyroxine','thyrox'],
  salt:'Levothyroxine Sodium',
  classLabel:'Thyroid Hormone',
  alternatives:['Levothyroxine IP (exact mcg dose)','Eltroxin','Thyrox'],
  note:'Thyroid brands can have narrow therapeutic margins; clinicians often advise sticking to a consistent brand unless monitored.'
 }
];

export default function Medicines({hi}:{hi:boolean}){
 const [q,setQ]=useState('');
 const [result,setResult]=useState<Awaited<ReturnType<typeof api.medicines>>|null>(null);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');

 const qLower=q.trim().toLowerCase();
 const saltMatches=qLower.length>=2
  ?SALT_REFERENCE.filter(e=>
   e.salt.toLowerCase().includes(qLower)||
   e.brands.some(b=>b.includes(qLower))||
   e.alternatives.some(a=>a.toLowerCase().includes(qLower))
  )
  :[];

 async function runSearch(term:string){
  const clean=term.trim();
  if(clean.length<2)return;
  setQ(clean);
  setBusy(true);
  setError('');
  setResult(null);
  try{
   const match=SALT_REFERENCE.find(e=>e.brands.some(b=>b.includes(clean.toLowerCase())));
   const fdaQuery=match?match.salt.split(' ')[0]:clean;
   setResult(await api.medicines(fdaQuery));
  }catch(e){
   setError((e as Error).message);
  }finally{
   setBusy(false);
  }
 }

 return <>
  <div className="welcome">
   <div>
    <span className="eyebrow">INFORMATION, WITH CONTEXT</span>
    <h1>{hi?'दवा जानकारी और सॉल्ट खोजें':'Know your medicines & active salts.'}</h1>
    <p>{hi?'दवा का नाम या सक्रिय घटक (सॉल्ट) खोजें और विकल्प देखें। फार्मासिस्ट से पुष्टि करें।':'Search a medicine or active salt to see its composition, generic equivalents, and safety labels.'}</p>
   </div>
  </div>
  <div className="notice">
   <BookOpen size={22}/>
   <div>
    <strong>{hi?'स्रोत: स्थानीय सॉल्ट संदर्भ + openFDA':'Sources: Educational Salt Reference + openFDA (US drug labels)'}</strong>
    <p>DrugBank Clinical and licensed Indian brand databases are not connected. Always confirm exact salt, strength, and formulation with a licensed pharmacist before substituting any medicine.</p>
   </div>
  </div>
  <section className="card">
   <form className="medicine-search" onSubmit={e=>{e.preventDefault();runSearch(q)}}>
    <label className="search-field">
     <Search size={19}/>
     <input required minLength={2} maxLength={80} value={q} onChange={e=>setQ(e.target.value)} placeholder={hi?'दवा या सॉल्ट, जैसे Dolo, Metformin, Pan 40':'Medicine or salt, e.g. Dolo 650, Metformin, Pan 40'} aria-label="Medicine or salt name"/>
    </label>
    <button className="primary" disabled={busy}>{busy?'Searching…':hi?'खोजें':'Search salt & labels'}</button>
   </form>
   <div className="organ-pills" style={{justifyContent:'flex-start',margin:'12px 0 6px',maxWidth:'none'}}>
    {['Metformin','Dolo 650','Atorvastatin','Pan 40','Amlodipine','Thyronorm'].map(chip=>(
     <button key={chip} type="button" onClick={()=>runSearch(chip)}>{chip}</button>
    ))}
   </div>

   {saltMatches.map(m=>(
    <article className="medicine-result" key={m.salt} style={{background:'#f7faf6',padding:'16px',borderRadius:10,marginTop:14,border:'1px solid #dce7dc'}}>
     <div className="row wrap between">
      <span className="tag"><Pill size={12} style={{display:'inline',marginRight:4}}/>Active Salt · {m.classLabel}</span>
      <span className="tag amber">Educational reference</span>
     </div>
     <h2 style={{marginTop:10}}>{m.salt}</h2>
     <p style={{marginTop:6}}><strong>Commonly available salt equivalents / alternatives:</strong> {m.alternatives.join(' · ')}</p>
     <p style={{marginTop:6,fontSize:12,color:'#6b7d6f'}}><ShieldAlert size={13} style={{display:'inline',marginRight:5,verticalAlign:'middle'}}/>{m.note}</p>
    </article>
   ))}

   {error&&<p className="error" role="alert">{error}</p>}
   {result?.results.map(r=>(
    <article className="medicine-result" key={r.id}>
     <span className="tag">openFDA US label · source text in English</span>
     <h2>{r.name}</h2>
     <p>{r.generic}</p>
     <details><summary>Labelled uses</summary><p>{r.uses||'Not listed in this source.'}</p></details>
     <details><summary>Warnings and precautions</summary><p>{r.warnings||'Not listed. Absence does not mean the medicine is safe for you.'}</p></details>
     <a href={r.source} target="_blank" rel="noreferrer">Read the original DailyMed label ↗</a>
    </article>
   ))}
   {result&&!result.results.length&&!saltMatches.length&&<div className="empty">No labels found. Try the active ingredient; ask a pharmacist to verify the packaging.</div>}
   {!result&&!saltMatches.length&&!busy&&!error&&(
    <div className="empty">
     <BookOpen size={38}/>
     <h3>{hi?'सॉल्ट से शुरुआत करें, अनुमान से नहीं।':'Start with the salt, not the guesswork.'}</h3>
     <p>Type a medicine name or click a quick example above to inspect its active salt, generic equivalents, and safety warnings.</p>
    </div>
   )}
  </section>
  <div className="card reference-card">
   <h3>Indian medicine reference</h3>
   <p>For Indian regulatory information, consult the Central Drugs Standard Control Organization. Product registration is not an individual treatment recommendation.</p>
   <a href="https://cdsco.gov.in/opencms/opencms/en/Drugs/" target="_blank" rel="noreferrer">CDSCO official drug information ↗</a>
  </div>
 </>;
}
