import type {AtlasPart} from './atlas';
import registry from './anatomy-registry.json';
const seer='https://training.seer.cancer.gov/anatomy/';
const digestive='https://www.niddk.nih.gov/health-information/digestive-diseases/digestive-system-how-it-works';
export type StructureInfo={kind:string;summary:string;detail:string;source:string;specific:boolean;region:string};
const systemInfo:Record<string,[string,string,string,string]>={
 skeleton:['Skeletal structure','Your skeleton supports your body and protects delicate organs.','Bones are living tissue. They work with muscles and joints to support movement.',seer+'skeletal/'],
 muscles:['Muscular structure','Skeletal muscles shorten to create movement and help hold your posture.','Muscles work with bones and joints. Many connect to bone through tendons.',seer+'muscular/'],
 joints:['Joint structure','Joints are places where bones meet. Their supporting tissues help guide or limit movement.','Different joints allow different amounts of motion. Some primarily provide stability.',seer+'skeletal/articulations.html'],
 vessels:['Cardiovascular structure','The heart and blood vessels move blood through your body.','Blood delivers oxygen and nutrients and carries waste products away.', 'https://www.nhlbi.nih.gov/health/heart'],
 nervous:['Nervous-system structure','The nervous system carries signals that help you sense, move and coordinate body functions.','This layer also includes sensory structures. The function of a specific nerve depends on its connections.',seer+'nervous/'],
 lymphatic:['Lymphatic structure','This system returns excess tissue fluid to the blood and helps your immune system respond to infection.','Lymph nodes filter lymph and contain immune cells.',seer+'lymphatic/'],
 viscera:['Internal structure','Internal organs work together in systems such as digestion, breathing and hormone regulation.','Use the name and shape to explore this structure in relation to the surrounding anatomy.',seer+'body/'],
 surface:['Body region','A body region is a named area used to describe where a structure is located.','This is a regional surface guide, rather than a separate organ.',seer+'body/terminology.html'],
 organs:['Organ','Organs contain different tissues working together to perform a function.','This is generic reference anatomy, not a scan of your body.',seer+'body/']
};
export function regionForPart(p:AtlasPart){
 const registered=(registry.byId as Record<string,string|null>)[p.id];if(registered)return registered;
 const n=p.name.toLowerCase();
 if(p.system==='viscera'&&/liver/.test(n))return 'liver';
 if(p.system==='viscera'&&/pancreas/.test(n))return 'pancreas';
 if(/^(left |right )?kidney/.test(n))return 'kidneys';
 if(p.system==='vessels'&&/atrium|ventricle|valve|leaflet|papillary|pulmonary trunk/.test(n))return 'heart';
 if(p.system==='organs'&&/heart/.test(n))return 'heart';
 if(p.system==='organs'&&/brain/.test(n))return 'brain';
 if(p.system==='viscera'&&/lung/.test(n))return 'lungs';
 if(p.system==='viscera'&&/stomach/.test(n))return 'stomach';
 if(p.system==='viscera'&&/duoden|jejun|ileum|colon|rectum|intestin|caecum/.test(n))return 'intestines';
 if(p.system==='viscera'&&/^thyroid gland/.test(n))return 'thyroid';
 if(p.system==='viscera'&&/urinary bladder/.test(n))return 'bladder';
 return p.system;
}
const organInfo:Record<string,[string,string,string]>={
 liver:['The liver processes nutrients and makes bile, a fluid that helps digest fats.','The highlighted parts may show the whole liver or one of its anatomical segments.',digestive],
 pancreas:['The pancreas makes digestive juices and hormones, including insulin, that help regulate blood sugar.','Blood sugar regulation involves several organs. A glucose or HbA1c result does not show pancreas damage.',digestive],
 kidneys:['Your kidneys filter blood, remove waste and extra water, and help balance salts and fluids.','Urine flows from the kidneys through the ureters to the bladder. Kidney tests need clinical context.','https://www.niddk.nih.gov/health-information/kidney-disease/kidneys-how-they-work'],
 heart:['Your heart pumps blood to your lungs and the rest of your body.','Its chambers and valves help move blood in the right direction. A cholesterol result does not measure heart damage.','https://www.nhlbi.nih.gov/health/heart/blood-flow'],
 lungs:['Your lungs bring oxygen into the blood and remove carbon dioxide as you breathe.','The left and right lungs are divided into lobes. The fine gas-exchange sacs are not resolved in this model.','https://www.nhlbi.nih.gov/health/lungs'],
 stomach:['Your stomach mixes food with acid and digestive juices.','It passes the mixture into the small intestine, where digestion continues.',digestive],
 intestines:['Your small intestine absorbs most nutrients. Your large intestine absorbs water and helps form stool.','Different segments have different roles. This model shows their overall shape, not microscopic lining.',digestive],
 brain:['Your brain processes information and coordinates many body functions.','It communicates with the body through the spinal cord and nerves.',seer+'nervous/organization/'],
 thyroid:['The thyroid releases hormones that help regulate how your body uses energy.','It sits in the neck. The nearby parathyroid glands have a different role.',seer+'endocrine/glands/thyroid.html'],
 bladder:['Your bladder temporarily stores urine before it leaves your body.','Urine reaches it through the ureters and leaves through the urethra.',seer+'urinary/components/bladder.html']
};
export function structureInfo(p:AtlasPart):StructureInfo{
 const region=regionForPart(p),n=p.name.toLowerCase();
 let [kind,summary,detail,source]=systemInfo[p.system]||systemInfo.viscera,specific=false;
 if(organInfo[region]){[summary,detail,source]=organInfo[region];kind='Organ anatomy';specific=true}
 else if(/tendon|aponeurosis/.test(n)){kind='Tendon / connective tissue';summary='This strong connective tissue transfers a muscle’s pull to its attachment.';detail='An aponeurosis is a broad, sheet-like tendon. These tissues are shown in a pale colour to distinguish them from muscle.';source=seer+'muscular/structure.html'}
 else if(/fascia/.test(n)){kind='Fascia';summary='Fascia is connective tissue that surrounds and separates structures such as muscles.';detail='Peeling back this covering makes the deeper structures easier to see.';source=seer+'muscular/structure.html'}
 else if(/ligament/.test(n)){kind='Ligament';summary='Ligaments are connective tissues that help support and stabilise joints.';detail='They help guide movement and limit excessive motion.';source=seer+'skeletal/articulations.html'}
 else if(/bursa/.test(n)){kind='Bursa';summary='A bursa is a small fluid-filled sac that helps reduce friction between moving tissues.';detail='Bursae can lie near tendons, muscles and joints.';source=seer+'skeletal/articulations.html'}
 else if(/cartilage/.test(n)){kind='Cartilage';summary='Cartilage is a firm but flexible supporting tissue.';detail='At many joints it covers bone ends, helping them move smoothly.';source=seer+'skeletal/articulations.html'}
 else if(/artery|arteries/.test(n)){kind='Artery';summary='Arteries carry blood away from the heart.';detail='They branch into smaller vessels that supply tissues. Some networks are grouped in this source model.';source=seer+'cardiovascular/blood/classification.html'}
 else if(/vein|venous/.test(n)){kind='Vein';summary='Veins return blood towards the heart.';detail='The vessel name identifies its route or the region it drains. Some networks are grouped in this source model.';source=seer+'cardiovascular/blood/classification.html'}
 return {kind,summary,detail,source,specific,region};
}
