import {z} from 'zod';
import {rangeStatus,organFor} from './medical.js';
export const evidenceSchema=z.object({
 id:z.string().min(1).max(120),name:z.string().min(1).max(100),value:z.string().max(60),unit:z.string().max(30),range:z.string().max(80),
 source:z.object({document:z.string().min(1).max(200),page:z.number().int().positive().nullable(),quote:z.string().max(1500),confidence:z.number().min(0).max(1).nullable()}),
 evidence:z.enum(['EXPLICIT','DERIVED','INFERRED']),verified:z.boolean(),date:z.string().max(30),synthetic:z.boolean().default(false)
});
export function evidenceFromReport(report){
 return (report?.rows||[]).map((r,i)=>evidenceSchema.parse({id:`${report.id}-${i}`,name:r.name,value:String(r.value),unit:r.unit||'',range:r.range||'',date:report.date||'',verified:report.verified===true,evidence:'EXPLICIT',synthetic:false,source:{document:report.title||'Reviewed report',page:r.source?.page||null,quote:r.source?.quote||`${r.name}: ${r.value} ${r.unit||''} · ${r.range||'range not supplied'}`,confidence:r.source?.confidence??null}}));
}
export function findingRegions(finding){
 const primary=organFor(finding.name);
 return primary==='pancreas'?['pancreas','liver']:primary?[primary]:[];
}
export function classifyEvidence(finding){
 if(!finding.verified||finding.evidence==='INFERRED')return {status:'unknown',attention:'information',label:'Needs review'};
 const status=rangeStatus(finding);
 return {status,attention:status==='high'||status==='low'?'outside-range':'information',label:status==='high'?'Above supplied range':status==='low'?'Below supplied range':status==='within'?'Within supplied range':'Range not comparable'};
}
export function sampleEvidence(){return [
 ['hba1c','HbA1c','8.2','%','4.0-5.6','2026-09-20'],
 ['alt','ALT','68','U/L','7-56','2026-09-20'],
 ['creatinine','Creatinine','0.9','mg/dL','0.7-1.3','2026-09-20'],
 ['ldl','LDL cholesterol','140','mg/dL','<100','2026-09-20']
 ].map(([id,name,value,unit,range,date])=>evidenceSchema.parse({id,name,value,unit,range,date,evidence:'EXPLICIT',verified:true,synthetic:true,source:{document:'Synthetic example report — not a patient',page:1,quote:`${name} ${value} ${unit} ${range}`,confidence:null}}));}
export function comparableTimeline(findings,name,unit){return findings.filter(f=>f.verified&&f.evidence!=='INFERRED'&&f.name.toLowerCase()===name.toLowerCase()&&f.unit===unit&&Number.isFinite(Number(f.value))&&f.value.trim()&&/^\d{4}-\d{2}-\d{2}$/.test(f.date)).sort((a,b)=>a.date.localeCompare(b.date));}
