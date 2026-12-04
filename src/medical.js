export const organs = {
 brain:{en:'Brain',hi:'मस्तिष्क',color:'#e6a8b8',description:['Coordinates thinking, movement, sensation, and many body functions.','सोच, गति, संवेदना और शरीर के कई कार्यों का समन्वय करता है।']},
 heart:{en:'Heart',hi:'हृदय',color:'#e12d39',description:['Pumps blood around the body. Lipid tests provide information used in assessing cardiovascular risk; they do not show the condition of the heart itself.','पूरे शरीर में रक्त पंप करता है। लिपिड जांच हृदय संबंधी जोखिम समझने में सहायक है; यह हृदय की स्थिति का प्रत्यक्ष चित्र नहीं है।']},
 lungs:{en:'Lungs',hi:'फेफड़े',color:'#ec8fa3',description:['Exchange oxygen and carbon dioxide as you breathe.','सांस लेते समय ऑक्सीजन और कार्बन डाइऑक्साइड का आदान-प्रदान करते हैं।']},
 liver:{en:'Liver',hi:'यकृत',color:'#c2412d',description:['Processes nutrients and produces proteins. Liver enzymes may be discussed alongside history and other tests.','पोषक तत्वों को संसाधित करता है और प्रोटीन बनाता है। लिवर एंजाइम की जांच को इतिहास और अन्य जांचों के साथ समझा जाता है।']},
 kidneys:{en:'Kidneys',hi:'गुर्दे',color:'#b03a48',description:['Filter blood and help regulate fluids. Creatinine is one of several measurements used to assess kidney function.','रक्त को छानते हैं और तरल संतुलन में मदद करते हैं। क्रिएटिनिन गुर्दे के कार्य का आकलन करने वाले कई मापों में से एक है।']},
 pancreas:{en:'Pancreas',hi:'अग्न्याशय',color:'#f59e0b',description:['Produces digestive enzymes and hormones, including insulin, which helps regulate blood glucose. A glucose result does not diagnose a pancreas condition.','पाचन एंजाइम और इंसुलिन जैसे हार्मोन बनाता है। ग्लूकोज़ का परिणाम अग्न्याशय की बीमारी का निदान नहीं करता।']},
 stomach:{en:'Stomach',hi:'पेट',color:'#e06d53',description:['Mixes food with digestive juices before it moves into the small intestine.','भोजन को छोटी आंत में जाने से पहले पाचक रसों के साथ मिलाता है।']},
 intestines:{en:'Intestines',hi:'आंतें',color:'#d97b6c',description:['Absorb nutrients and water and process digestive waste.','पोषक तत्वों और पानी को अवशोषित करती हैं और पाचन के अपशिष्ट को संसाधित करती हैं।']}
};
export function organFor(name){
 const n=String(name||'').toLowerCase();
 if(/cholesterol|\bldl\b|\bhdl\b|triglyceride|troponin|\bbnp\b/.test(n))return 'heart';
 if(/glucose|hba1c|blood sugar|insulin|amylase|lipase/.test(n))return 'pancreas';
 if(/creatinine|egfr|urea|\bbun\b|uric acid/.test(n))return 'kidneys';
 if(/\balt\b|\bast\b|sgpt|sgot|bilirubin|alkaline phosphatase|\bggt\b|albumin/.test(n))return 'liver';
 if(/spo2|oxygen saturation|fev1|fvc|spirometry|peak flow/.test(n))return 'lungs';
 if(/gastrin|h\.?\s*pylori|pepsinogen/.test(n))return 'stomach';
 if(/calprotectin|celiac|ttg|occult blood/.test(n))return 'intestines';
 return null;
}
export function systemContextFor(name){
 const n=String(name||'').toLowerCase();
 if(/\btsh\b|\bt3\b|\bt4\b|thyroid/.test(n))return {en:'Endocrine / Thyroid axis (no single thyroid mesh in simplified viewer)',hi:'अंतःस्रावी / थायरॉइड तंत्र (सरल मॉडल में अलग थायरॉइड मेश नहीं है)'};
 if(/hemoglobin|\bhb\b|\bwbc\b|\brbc\b|platelet|hematocrit|\besr\b/.test(n))return {en:'Blood & Circulatory system (system-wide measurement, not a single organ)',hi:'रक्त और परिसंचरण तंत्र (पूरे शरीर का माप, किसी एक अंग तक सीमित नहीं)'};
 return null;
}
export function rangeStatus(row){
 if(!row.unit?.trim()||!String(row.value).trim()||!/^[-+]?\d*\.?\d+$/.test(String(row.value).trim()))return 'unknown';
 const value=Number(row.value); const ref=String(row.range).replace(/[–—]/g,'-').trim();
 const pair=ref.match(/^(-?\d*\.?\d+)\s*(?:-|to)\s*(-?\d*\.?\d+)$/i);
 if(pair){const lo=Number(pair[1]),hi=Number(pair[2]);if(lo>hi)return 'unknown';return value<lo?'low':value>hi?'high':'within';}
 const single=ref.match(/^(<=|>=|<|>|≤|≥)\s*(-?\d*\.?\d+)$/);
 if(single){const b=Number(single[2]);switch(single[1]){case '<':return value<b?'within':'high';case '<=':case '≤':return value<=b?'within':'high';case '>':return value>b?'within':'low';default:return value>=b?'within':'low';}}
 return 'unknown';
}
export function parseReport(text){
 const rows=[];
 for(const raw of String(text||'').split(/\r?\n/)){
  const line=raw.replace(/\s+/g,' ').trim();
  if(!line)continue;
  // Supports: "Test Name 108 mg/dL 70-99", "Test Name: 108 mg/dL (70 - 99)", "Test Name 108 H mg/dL 70-99"
  const match=line.match(/^([A-Za-z][A-Za-z0-9 ()/%.,-]{1,65}?)\s*[:\-–]?\s+([-+]?\d*\.?\d+)\s*(?:[HL]\b)?\s+([a-zA-Zµμ%/\d.^]+)\s*\(?\s*(<?=?\s*\d*\.?\d+\s*(?:-|–|—|to)\s*\d*\.?\d+|[<>≤≥]=?\s*\d*\.?\d+)\s*\)?$/i);
  if(match){
   rows.push({name:match[1].replace(/[:\-–]+$/,'').trim(),value:match[2],unit:match[3],range:match[4].trim()});
  }
 }
 return rows;
}
export function insight(row,hi=false){
 const status=rangeStatus(row),organ=organFor(row.name),sysCtx=systemContextFor(row.name);
 const result=hi ? status==='unknown'?'इस परिणाम की तुलना नहीं की जा सकती। प्रयोगशाला की इकाई और लागू संदर्भ सीमा की पुष्टि करें।':status==='within'?'यह मान दर्ज की गई प्रयोगशाला सीमा में है। अकेला परिणाम अच्छे स्वास्थ्य की गारंटी नहीं है।':'यह मान दर्ज की गई प्रयोगशाला सीमा से '+(status==='high'?'अधिक':'कम')+' है। इसका अर्थ इतिहास, लक्षणों और अन्य परिणामों पर निर्भर करता है।' : status==='unknown'?'This result cannot be compared. Confirm the unit and applicable laboratory reference range.':status==='within'?'This value is within the entered laboratory range. A single result does not guarantee good health.':`This value is ${status==='high'?'above':'below'} the entered laboratory range. Its meaning depends on your history, symptoms, and other results.`;
 const connection=organ?organs[organ].description[hi?1:0]:sysCtx?sysCtx[hi?'hi':'en']:hi?'इस परिणाम को किसी एक अंग से नहीं जोड़ा गया है।':'This finding is not mapped to a single organ.';
 return {status,organ,text:result,connection,question:hi?'क्या यह सीमा मुझ पर लागू होती है? क्या उपवास, दवा या जांच विधि ने परिणाम को प्रभावित किया? क्या दोबारा जांच जरूरी है?':'Does this reference range apply to me? Could fasting, medicines, or the test method affect this result? Is follow-up testing needed?'};
}
export const sampleText='Fasting glucose 108 mg/dL 70-99\nTotal cholesterol 212 mg/dL <200\nCreatinine 0.9 mg/dL 0.7-1.3\nALT 28 U/L 7-56\nHemoglobin 14.2 g/dL 13-17';
