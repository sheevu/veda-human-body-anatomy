import {classifyEvidence,findingRegions} from './health-evidence.js';
export const regions={
 brain:{en:'Brain',hi:'मस्तिष्क',system:'Nervous system',systemHi:'तंत्रिका तंत्र'},
 heart:{en:'Heart',hi:'हृदय',system:'Cardiovascular system',systemHi:'हृदय और रक्त संचार तंत्र'},
 lungs:{en:'Lungs',hi:'फेफड़े',system:'Respiratory system',systemHi:'श्वसन तंत्र'},
 liver:{en:'Liver',hi:'यकृत',system:'Digestive system',systemHi:'पाचन तंत्र'},
 stomach:{en:'Stomach',hi:'आमाशय',system:'Digestive system',systemHi:'पाचन तंत्र'},
 pancreas:{en:'Pancreas',hi:'अग्न्याशय',system:'Digestive / endocrine system',systemHi:'पाचन / अंतःस्रावी तंत्र'},
 kidneys:{en:'Kidneys',hi:'गुर्दे',system:'Urinary system',systemHi:'मूत्र तंत्र'},
 intestines:{en:'Intestines',hi:'आंतें',system:'Digestive system',systemHi:'पाचन तंत्र'},
 skeleton:{en:'Skeleton',hi:'कंकाल',system:'Skeletal system',systemHi:'कंकाल तंत्र'},
 muscles:{en:'Muscles',hi:'मांसपेशियां',system:'Muscular system',systemHi:'पेशी तंत्र'},
 surface:{en:'Outer body',hi:'बाहरी शरीर',system:'Integumentary system',systemHi:'त्वचा तंत्र'}
};
// Used only by the build-time registry generator. Runtime rendering uses exact IDs.
export function curatedRegion(p){
 const n=p.name.toLowerCase();
 if(p.id==='kidney-left'||p.id==='kidney-right'||/^(left |right )?kidney$/.test(n))return 'kidneys';
 if(p.system==='vessels'&&/atrium|ventricle|valve|leaflet|papillary|pulmonary trunk/.test(n))return 'heart';
 if(p.system==='nervous'&&/gyrus|sulcus|lobule|cerebell|thalam|hippocamp|amygdal|corpus callosum|cuneus|insula|midbrain|^pons$|medulla oblongata|vermis|culmen|declive|pyram|caudate|putamen|globus pallid|fornix|commissure|collicul/.test(n)&&!/spinal|spinocerebell/.test(n))return 'brain';
 if(p.system==='viscera'){
  if(/liver/.test(n))return 'liver';if(n==='pancreas')return 'pancreas';if(/lobe of .*lung/.test(n))return 'lungs';if(n==='stomach')return 'stomach';
  if(/^(ascending|descending|sigmoid|transverse) colon$|^duodenum$|part of (ileum|jejunum)$|^rectum$/.test(n))return 'intestines';
 }
 return ['skeleton','muscles','surface'].includes(p.system)?p.system:null;
}
export function mappedFindings(findings,region){return findings.filter(f=>f.verified&&f.evidence!=='INFERRED'&&findingRegions(f).includes(region));}
export function visualState(findings,region,selected=false){
 if(selected)return 'selected';const linked=mappedFindings(findings,region);if(!linked.length)return 'unmapped';
 if(linked.some(f=>classifyEvidence(f).attention==='outside-range'))return 'attention';
 return linked.every(f=>classifyEvidence(f).status==='within')?'normal':'related';
}
export const stateColors={selected:'#f5cb78',attention:'#ee9867',normal:'#72c6ae',related:'#65bce2',unmapped:null};
export const stateLabels={selected:'Selected',attention:'Needs attention · report range',normal:'Normal · within supplied range',related:'Related to report finding',unmapped:'No mapped information'};
