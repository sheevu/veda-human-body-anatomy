import test from 'node:test';import assert from 'node:assert/strict';
import {evidenceSchema,classifyEvidence,sampleEvidence,findingRegions,comparableTimeline,evidenceFromReport} from '../src/health-evidence.js';
test('unreviewed and inferred facts never generate abnormal-organ attention',()=>{
 const f=sampleEvidence()[0];assert.equal(classifyEvidence({...f,verified:false}).attention,'information');assert.equal(classifyEvidence({...f,evidence:'INFERRED'}).attention,'information');assert.equal(classifyEvidence(f).attention,'outside-range');
});
test('missing ranges, reversed ranges and nonnumeric values stay unknown',()=>{const f=sampleEvidence()[0];for(const edit of [{range:''},{range:'9-1'},{value:'<5'},{unit:''}])assert.equal(classifyEvidence({...f,...edit}).status,'unknown')});
test('observations preserve provenance without invented confidence and page',()=>{const f=evidenceFromReport({id:'r',title:'Local record',date:'2026-09-20',verified:true,rows:[{name:'ALT',value:'68',unit:'U/L',range:'7-56'}]})[0];assert.equal(f.source.page,null);assert.equal(f.source.confidence,null);assert.equal(f.source.document,'Local record');assert.equal(f.evidence,'EXPLICIT');});
test('mapping supports multiple systems and timelines exclude incompatible units',()=>{const f=sampleEvidence()[0];assert.deepEqual(findingRegions(f),['pancreas','liver']);assert.equal(comparableTimeline([f,{...f,unit:'mmol/mol'},{...f,verified:false}],f.name,f.unit).length,1)});
test('schema rejects unsupported evidence and invalid confidence',()=>{const f=sampleEvidence()[0];assert.equal(evidenceSchema.safeParse({...f,evidence:'DIAGNOSED'}).success,false);assert.equal(evidenceSchema.safeParse({...f,source:{...f.source,confidence:2}}).success,false)});
