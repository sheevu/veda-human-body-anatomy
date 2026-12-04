export type SystemId =
  | 'skeletal'
  | 'muscular'
  | 'cardiac'
  | 'sensory'
  | 'arterial'
  | 'venous'
  | 'nervous'
  | 'respiratory'
  | 'digestive'
  | 'urinary'
  | 'lymphatic'
  | 'endocrine'
  | 'reproductive'
  | 'integumentary'
  | 'connective';

export interface SystemMeta {
  id: SystemId;
  name: string;
  hi: string;
  color: string;
  description: string;
  descriptionHi: string;
}

export const SYSTEMS: SystemMeta[] = [
  {
    id: 'skeletal',
    name: 'Skeleton',
    hi: 'कंकाल तंत्र',
    color: '#e2d9ba',
    description: 'Bones form the supporting framework of the body, protect organs, and provide attachment points for muscles. Internal marrow stores minerals and produces blood cells.',
    descriptionHi: 'हड्डियां शरीर को ढांचा देती हैं, आंतरिक अंगों की रक्षा करती हैं और मांसपेशियों को सहारा देती हैं। अस्थि मज्जा रक्त कोशिकाओं का निर्माण करती है।'
  },
  {
    id: 'muscular',
    name: 'Muscles',
    hi: 'मांसपेशियां',
    color: '#a85b50',
    description: 'Skeletal muscles generate movement by pulling on attachments. Together with tendons, they move joints, stabilize posture, and produce heat.',
    descriptionHi: 'मांसपेशियां संकुचित होकर गति उत्पन्न करती हैं। ये जोड़ों को गति देती हैं, शारीरिक संतुलन बनाए रखती हैं और ऊर्जा बनाती हैं।'
  },
  {
    id: 'cardiac',
    name: 'Heart',
    hi: 'हृदय',
    color: '#b96760',
    description: 'The heart is a muscular pump with four chambers. Its valves direct blood forward through pulmonary and systemic circulatory circuits.',
    descriptionHi: 'हृदय चार कक्षों वाला एक शक्तिशाली पंप है। यह फेफड़ों और संपूर्ण शरीर में निरंतर रक्त संचार बनाए रखता है।'
  },
  {
    id: 'sensory',
    name: 'Sensory organs',
    hi: 'संवेदी अंग',
    color: '#b0c8ce',
    description: 'Structures supporting special senses, including sight, hearing, and balance. Specialized receptors convey information to the central nervous system.',
    descriptionHi: 'विशेष इंद्रियों (दृष्टि, श्रवण, संतुलन) के अंग। ये संवेदी संकेत ग्रहण कर तंत्रिका तंत्र तक पहुंचाते हैं।'
  },
  {
    id: 'arterial',
    name: 'Arteries',
    hi: 'धमनियां',
    color: '#c05245',
    description: 'Arteries transport oxygenated and nutrient-rich blood away from the heart to tissues under pulsatile hydraulic pressure.',
    descriptionHi: 'धमनियां हृदय से शुद्ध व ऑक्सीजन युक्त रक्त को शरीर के सभी अंगों और ऊतकों तक पहुंचाती हैं।'
  },
  {
    id: 'venous',
    name: 'Veins',
    hi: 'शिराएं',
    color: '#527c9f',
    description: 'Veins return deoxygenated blood and metabolic byproducts from periphery back toward the heart through low-pressure valve-guided pathways.',
    descriptionHi: 'शिराएं शरीर के अंगों से अशुद्ध रक्त को वापस हृदय और फेफड़ों तक ले जाती हैं।'
  },
  {
    id: 'nervous',
    name: 'Nervous system',
    hi: 'तंत्रिका तंत्र',
    color: '#d8b565',
    description: 'The brain, spinal cord, and peripheral nerves coordinate sensation, conscious thought, motor activity, and involuntary visceral homeostasis.',
    descriptionHi: 'मस्तिष्क, रीढ़ की हड्डी और तंत्रिकाएं शरीर के सभी अंगों के कार्यों, संवेदनाओं और विचारों का समन्वय करती हैं।'
  },
  {
    id: 'respiratory',
    name: 'Respiratory',
    hi: 'श्वसन तंत्र',
    color: '#b98991',
    description: 'Airways and lungs exchange oxygen and carbon dioxide between ambient air and circulating blood across delicate alveolar membranes.',
    descriptionHi: 'फेफड़े और श्वसन मार्ग सांस लेने पर ऑक्सीजन को रक्त में मिलाते हैं और कार्बन डाइऑक्साइड को बाहर निकालते हैं।'
  },
  {
    id: 'digestive',
    name: 'Digestive',
    hi: 'पाचन तंत्र',
    color: '#b8916b',
    description: 'The gastrointestinal tract mechanically and chemically breaks down food, absorbs vital nutrients and hydration, and expels digestive residue.',
    descriptionHi: 'भोजन को पचाने, पोषक तत्वों और जल को अवशोषित करने तथा अपशिष्ट को बाहर निकालने का कार्य करता है।'
  },
  {
    id: 'urinary',
    name: 'Urinary',
    hi: 'मूत्र तंत्र',
    color: '#b47961',
    description: 'Kidneys continuously filter blood volume, balancing systemic hydration, blood pressure, electrolytes, and clearing metabolic toxins.',
    descriptionHi: 'गुर्दे रक्त को छानकर अपशिष्ट और अतिरिक्त पानी को मूत्र के रूप में शरीर से बाहर निकालते हैं और तरल संतुलन बनाए रखते हैं।'
  },
  {
    id: 'lymphatic',
    name: 'Lymphatic',
    hi: 'लसीका तंत्र',
    color: '#879f7c',
    description: 'Vascular conduits and nodal filters transport interstitial fluid, dietary lipids, and orchestrate cellular immune defense against pathogens.',
    descriptionHi: 'अतिरिक्त तरल पदार्थ को रक्त में लौटाता है और संक्रमण व बीमारियों से लड़ने में प्रतिरक्षा प्रणाली की मदद करता है।'
  },
  {
    id: 'endocrine',
    name: 'Endocrine',
    hi: 'अंतःस्रावी तंत्र',
    color: '#c5a09a',
    description: 'Glands release biochemical messengers (hormones) directly into the bloodstream to regulate metabolism, circadian rhythm, and cellular repair.',
    descriptionHi: 'ग्रंथियां हार्मोन स्रावित कर चयापचय, वृद्धि, तनाव और शरीर के आंतरिक संतुलन को नियंत्रित करती हैं।'
  },
  {
    id: 'reproductive',
    name: 'Reproductive',
    hi: 'प्रजनन तंत्र',
    color: '#bda098',
    description: 'Specialized biological structures responsible for producing gametes, sustaining cellular reproduction, and synthesizing sex hormones.',
    descriptionHi: 'प्रजनन कोशिकाएं और हार्मोन उत्पन्न करने वाले विशेष अंग।'
  },
  {
    id: 'integumentary',
    name: 'Body surface',
    hi: 'शरीर की सतह / त्वचा',
    color: '#ba9b7d',
    description: 'The outermost anatomical protective boundary. Shields underlying tissues against microbial infiltration, UV radiation, and dehydration.',
    descriptionHi: 'शरीर का बाहरी सुरक्षात्मक आवरण जो रोगाणुओं से रक्षा करता है और तापमान नियंत्रित करता है।'
  },
  {
    id: 'connective',
    name: 'Connective tissue',
    hi: 'संयोजी ऊतक',
    color: '#aec3bb',
    description: 'Fibrous fascia, cartilage, and stabilizing ligaments that distribute biomechanical load and anchor organs within anatomical compartments.',
    descriptionHi: 'उपास्थि, स्नायुबंधन और प्रावरणी जो अंगों को सहारा देते हैं और जोड़ों को स्थिरता प्रदान करते हैं।'
  }
];

export interface Part {
  id: string;
  name: string;
  conceptId: string;
  system: SystemId;
  chunk: number;
  positions: number;
  normals: number;
  indices: number;
  vertexCount: number;
  indexCount: number;
  bounds: [number[], number[]];
}

export interface Concept {
  id: string;
  name: string;
  elements: string[];
}

export interface Atlas {
  version: string;
  sex?: 'male';
  source?: string;
  scope?: string;
  parts: Part[];
  concepts: Concept[];
  chunks: { url: string; bytes: number; gzip?: string; gzipBytes?: number }[];
  triangles: number;
}

export type View = 'three-quarter' | 'front' | 'side' | 'back';

export interface SceneState {
  inspectorOpen?: boolean;
  explode: number;
  visible: SystemId[];
  selected: string[];
  isolate: boolean;
  view: View;
  rotate: boolean;
  reset: number;
  highlightedIds?: string[];
  zoomDelta?: number;
  focusTimestamp?: number;
}

export const DEFAULT_VISIBLE: SystemId[] = [
  'cardiac',
  'sensory',
  'skeletal',
  'muscular',
  'arterial',
  'venous',
  'nervous',
  'respiratory',
  'digestive',
  'urinary',
  'lymphatic',
  'endocrine',
  'reproductive',
  'connective'
];

/** Map BodyParts3D concept or part name to VedaShield's 8 clinical organ categories */
export function conceptToRegion(name: string): string | null {
  const n = name.toLowerCase();
  if (/kidney|renal/.test(n)) return 'kidneys';
  if (/liver|hepatic/.test(n)) return 'liver';
  if (/pancreas|pancreatic/.test(n)) return 'pancreas';
  if (/heart|cardiac|myocardium|atrium|ventricle|aorta/.test(n)) return 'heart';
  if (/lung|pulmonary|bronch/.test(n)) return 'lungs';
  if (/stomach|gastric/.test(n)) return 'stomach';
  if (/intestine|colon|ileum|jejunum|duodenum|bowel|cecum|rectum/.test(n)) return 'intestines';
  if (/brain|cerebr|cerebell|thalam|cortex|neural/.test(n)) return 'brain';
  return null;
}

export const EXPLANATIONS: Record<string, { en: string; hi: string }> = {
  heart: {
    en: 'A muscular pump in the chest. Its right side sends blood to the lungs; its left side drives systemic oxygenated circulation throughout the body.',
    hi: 'छाती में स्थित एक पेशीय पंप। इसका दायां भाग फेफड़ों में रक्त भेजता है और बायां भाग संपूर्ण शरीर में ऑक्सीजन युक्त रक्त प्रवाहित करता है।'
  },
  liver: {
    en: 'A vital metabolic powerhouse beneath the right diaphragm. It processes digested nutrients, produces digestive bile, synthesizes clotting factors, and filters blood toxins.',
    hi: 'दाहिनी डायाफ्राम के नीचे स्थित प्रमुख अंग। यह पोषक तत्वों को संसाधित करता है, पित्त बनाता है, प्रोटीन का निर्माण करता है और विषाक्त पदार्थों को छानता है।'
  },
  brain: {
    en: 'The central command organ of the human nervous system. Millions of neural networks coordinate thought, sensory perception, locomotion, speech, and autonomic reflexes.',
    hi: 'मानव तंत्रिका तंत्र का सर्वोच्च नियंत्रण केंद्र। यह सोचने, समझने, संवेदनाओं, गति और सभी शारीरिक प्रक्रियाओं का संचालन करता है।'
  },
  stomach: {
    en: 'A hollow muscular organ between the esophagus and small intestine. It churns food and secretes hydrochloric acid and intrinsic factor for digestion.',
    hi: 'पाचन तंत्र का मुख्य अंग जो भोजन को पाचक रसों और अम्ल के साथ मिलाकर पचाने में सहायता करता है।'
  },
  pancreas: {
    en: 'An endocrine and exocrine organ nestled behind the stomach. It synthesizes pancreatic juice for lipid/protein breakdown and secretes insulin and glucagon to balance glucose.',
    hi: 'पेट के पीछे स्थित ग्रंथि। यह पाचन एंजाइम बनाने के साथ-साथ इंसुलिन और ग्लूकागन जैसे हार्मोन स्रावित कर रक्त शर्करा को नियंत्रित करती है।'
  },
  kidneys: {
    en: 'Paired retroperitoneal organs that continuously filter blood, regulate electrolyte balance, control systemic blood pressure, and produce urine.',
    hi: 'रक्त को निरंतर छानने, तरल और लवणों का संतुलन बनाए रखने तथा अपशिष्ट को मूत्र के रूप में बाहर निकालने वाले अंग।'
  },
  'urinary bladder': {
    en: 'A compliant, muscular pelvic reservoir that stores urine conveyed from the kidneys via ureters until voluntary micturition occurs.',
    hi: 'मूत्राशय: गुर्दों से आने वाले मूत्र को अस्थायी रूप से संग्रहित करने वाला लचीला पेशीय अंग।'
  },
  trachea: {
    en: 'The primary cartilaginous airway connecting the larynx to main bronchi, maintaining patency during inspiration and expiration.',
    hi: 'श्वासनली: उपास्थि के छल्लों से बनी वायु नली जो गले से फेफड़ों तक हवा पहुंचाने का कार्य करती है।'
  },
  diaphragm: {
    en: 'A dome-shaped musculotendinous partition separating thoracic and abdominal cavities, serving as the chief muscle of respiration.',
    hi: 'डायाफ्राम: छाती और पेट को अलग करने वाली प्रमुख श्वसन पेशी जो सांस लेने और छोड़ने में मदद करती है।'
  }
};

export function getStructureExplanation(name: string, system: SystemId, hi = false): string {
  const n = name.toLowerCase();
  for (const [key, exp] of Object.entries(EXPLANATIONS)) {
    if (n.includes(key)) return hi ? exp.hi : exp.en;
  }
  const sys = SYSTEMS.find(s => s.id === system);
  return sys ? (hi ? sys.descriptionHi : sys.description) : '';
}
