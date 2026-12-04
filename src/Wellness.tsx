import {useState} from 'react';
import {AlertTriangle,ArrowRight,HeartPulse,Leaf,Moon,Sparkles,Stethoscope} from 'lucide-react';

type Category='all'|'ayurveda'|'nutrition'|'lifestyle'|'prevention';

const items=[
 {
  category:'nutrition' as const,
  icon:Leaf,
  style:'nutrition',
  tag:'Nutrition · WHO',
  evidenceEn:'Clinically established',
  evidenceHi:'चिकित्सकीय प्रमाणित',
  titleEn:'Make room for variety',
  titleHi:'पोषण में विविधता',
  textEn:'Whole grains, pulses, fruit and vegetables contribute to a varied diet. Your needs depend on your age, health, and activity.',
  textHi:'साबुत अनाज, दालें, फल और सब्जियां विविध आहार में योगदान देती हैं। आपकी जरूरतें उम्र, स्वास्थ्य और गतिविधि पर निर्भर करती हैं।',
  cautionEn:'',
  cautionHi:'',
  url:'https://www.who.int/news-room/fact-sheets/detail/healthy-diet'
 },
 {
  category:'prevention' as const,
  icon:HeartPulse,
  style:'prevention',
  tag:'Prevention · MedlinePlus',
  evidenceEn:'Clinically established',
  evidenceHi:'चिकित्सकीय प्रमाणित',
  titleEn:'See the context, not just the number',
  titleHi:'अपनी लैब रिपोर्ट समझें',
  textEn:'Reference ranges can vary between laboratories and people. One result cannot describe your whole health. Bring your report and questions to your clinician.',
  textHi:'लैब सीमा विधि और व्यक्ति के अनुसार बदल सकती है। एक परिणाम पूरी स्वास्थ्य स्थिति नहीं बताता। अपनी रिपोर्ट चिकित्सक को दिखाएं।',
  cautionEn:'',
  cautionHi:'',
  url:'https://medlineplus.gov/lab-tests/how-to-understand-your-lab-results/'
 },
 {
  category:'ayurveda' as const,
  icon:Sparkles,
  style:'ayurveda',
  tag:'Ayurveda · NCCIH',
  evidenceEn:'Traditional use · limited clinical evidence',
  evidenceHi:'पारंपरिक उपयोग · सीमित शोध',
  titleEn:'Tradition, with an evidence lens',
  titleHi:'आयुर्वेद को प्रमाण के साथ समझें',
  textEn:'High-quality clinical evidence for many Ayurvedic preparations is limited. Some preparations can contain heavy metals. Tell your clinician about herbs and supplements, and do not replace prescribed care.',
  textHi:'आयुर्वेद पर उच्च गुणवत्ता वाले शोध सीमित हैं। कुछ उत्पादों में धातुएं हो सकती हैं। सभी जड़ी-बूटियों और सप्लीमेंट की जानकारी चिकित्सक को दें; निर्धारित उपचार न बदलें।',
  cautionEn:'Herb-drug caution: Ashwagandha may interact with thyroid or sedative medicines; concentrated turmeric/curcumin may increase bleeding risk with anticoagulants.',
  cautionHi:'दवा परस्पर क्रिया चेतावनी: अश्वगंधा थायरॉइड या नींद की दवाओं के साथ और हल्दी सप्लीमेंट रक्त पतला करने वाली दवाओं के साथ प्रतिक्रिया कर सकते हैं।',
  url:'https://www.nccih.nih.gov/health/ayurvedic-medicine-in-depth'
 },
 {
  category:'lifestyle' as const,
  icon:Moon,
  style:'prevention',
  tag:'Activity & Sleep · WHO',
  evidenceEn:'Clinically established',
  evidenceHi:'चिकित्सकीय प्रमाणित',
  titleEn:'Movement and restorative sleep',
  titleHi:'नियमित गतिविधि और पर्याप्त नींद',
  textEn:'Adults generally benefit from 150–300 minutes of moderate aerobic activity weekly and 7–9 hours of regular sleep, adapted to age and medical guidance.',
  textHi:'वयस्कों को आमतौर पर सप्ताह में 150–300 मिनट मध्यम व्यायाम और 7–9 घंटे की नियमित नींद से लाभ होता है (चिकित्सक की सलाह अनुसार)।',
  cautionEn:'',
  cautionHi:'',
  url:'https://www.who.int/news-room/fact-sheets/detail/physical-activity'
 }
];

export default function Wellness({hi}:{hi:boolean}){
 const [cat,setCat]=useState<Category>('all');
 const visible=items.filter(i=>cat==='all'||i.category===cat);

 return <>
  <div className="welcome">
   <div>
    <span className="eyebrow">SMALL STEPS, THOUGHTFUL CARE</span>
    <h1>{hi?'दैनिक स्वास्थ्य और आयुर्वेद':'A little care, every day.'}</h1>
    <p>{hi?'विश्वसनीय स्रोतों से सामान्य जानकारी। व्यक्तिगत उपचार नहीं।':'General education from named sources, clearly separating traditional use from clinical evidence.'}</p>
   </div>
  </div>
  <div className="layer-tabs" role="group" aria-label="Wellness categories" style={{justifyContent:'flex-start',marginBottom:18}}>
   {([
    ['all',hi?'सभी':'All'],
    ['ayurveda',hi?'आयुर्वेद':'Ayurveda'],
    ['nutrition',hi?'पोषण':'Nutrition'],
    ['lifestyle',hi?'व्यायाम और नींद':'Activity & Sleep'],
    ['prevention',hi?'रोकथाम':'Prevention']
   ] as const).map(([id,label])=><button key={id} className={cat===id?'active':''} onClick={()=>setCat(id)}>{label}</button>)}
  </div>
  <div className="wellness-grid">
   {visible.map(({icon:Icon,...c})=>(
    <article className="card wellness-card" key={c.tag+c.titleEn}>
     <div className={'wellness-art '+c.style}><Icon size={62} strokeWidth={1}/><span className="art-circle"/></div>
     <div className="row wrap between" style={{marginBottom:6}}>
      <span className="eyebrow">{c.tag}</span>
      <span className="tag amber">{hi?c.evidenceHi:c.evidenceEn}</span>
     </div>
     <h2>{hi?c.titleHi:c.titleEn}</h2>
     <p>{hi?c.textHi:c.textEn}</p>
     {c.cautionEn&&<div className="notice" style={{margin:'14px 0 0',padding:'10px 12px'}}><AlertTriangle size={16}/><div><p style={{margin:0}}>{hi?c.cautionHi:c.cautionEn}</p></div></div>}
     <a href={c.url} target="_blank" rel="noreferrer">{hi?'स्रोत पढ़ें':'Read the source'}<ArrowRight size={16}/></a>
    </article>
   ))}
  </div>
  <div className="education-strip">
   <Stethoscope size={24}/>
   <div>
    <strong>{hi?'अगली मुलाकात की तैयारी करें':'Make your next appointment count'}</strong>
    <p>{hi?'अपने लक्षण, दवाएं, जड़ी-बूटियां, एलर्जी और सवाल लिखें। गंभीर लक्षण हों तो तत्काल चिकित्सा सहायता लें।':'Bring your report, a list of medicines and herbal supplements, symptoms, and questions. For severe or rapidly worsening symptoms, seek urgent medical care.'}</p>
   </div>
  </div>
 </>;
}
