"""Inventory every supplied OBJ; retain original bytes, labels and source coordinates.
No source file is changed. Explicit UV/MTL availability is recorded, never invented.
Run: python scripts/prepare-local-obj.py [source directory]
"""
from pathlib import Path
import sys,json,re,hashlib,shutil,collections
ROOT=Path(__file__).resolve().parents[1]
SOURCE=Path(sys.argv[1]) if len(sys.argv)>1 else ROOT.parent/'Asstes'/'isa_BP3D_4.0_obj_99'
OUT=ROOT/'public/models/obj';OUT.mkdir(parents=True,exist_ok=True)
atlas=json.loads((ROOT/'public/models/atlas/manifest.json').read_text())
def normalized(s):return re.sub(r'[^a-z0-9]','',s.lower().replace(' of ',' '))
lookup={normalized(p['name']):p['system'] for p in atlas['parts']}
def system(name):
 n=name.lower()
 if normalized(n) in lookup:return lookup[normalized(n)]
 if re.search(r'arter|vein|venous|aorta|atrium|ventric|heart|valve|papillary',n):return 'vessels'
 if re.search(r'nerve|gangli|plexus|brain|cerebr|cerebell|cortex|thalam|spinal cord|medulla|pons|eye|retina|optic|cochle|labyrinth',n):return 'nervous'
 if re.search(r'lymph|spleen|thymus|tonsil',n):return 'lymphatic'
 if re.search(r'muscle|biceps|triceps|tendon|aponeurosis|deltoid|glute|rectus|oblique|vastus|iliacus|psoas|sartorius|gastrocnemius|soleus|tibialis|flexor|extensor|adductor|abductor|masseter|trapezius|serratus|latissimus|pectoralis|diaphragm|lumbrical|interosse|opponens|gemellus|gracilis|pectineus|piriformis|plantaris|popliteus|quadratus|semimembranosus|semitendinosus|coccygeus|sphincter|puborectalis|subclavius|transversus|levatores|pronator|supinator|anconeus|brachialis|brachioradialis|coracobrachialis|palmaris|supraspinatus|infraspinatus|teres|orbicularis|buccinator|zygomatic|levator|depressor|scalene|splenius|longissimus|iliocostalis|multifidus|rotatores|obturator|pterygoid|stylohyoid|digastric|sternohyoid|sternothyroid|omohyoid|thyrohyoid|mylohyoid|geniohyoid|sternocleidomastoid',n):return 'muscles'
 if re.search(r'ligament|cartilage|bursa|joint|meniscus|articular|disc',n):return 'joints'
 if re.search(r'bone|vertebra|rib\b|femur|humerus|tibia|fibula|radius|ulna|scapula|clavicle|sternum|sacrum|patella|carpal|tarsal|phalange|pelvis|skull|coccyx|mandible|maxilla|calcaneus|talus|ilium|ischium|pubis|metacarp|metatars|tooth|teeth',n):return 'skeleton'
 if re.search(r'skin|surface|region|fascia|subcutaneous',n):return 'surface'
 return 'viscera'
parts=[];fail=[]
for path in sorted(SOURCE.rglob('*.obj')):
 data=path.read_bytes();text=data.decode('utf8',errors='replace');lines=text.splitlines()
 def field(label):
  m=re.search(r'^# '+re.escape(label)+r'[ \t]*:[ \t]*([^\r\n]+)$',text,re.M);return m.group(1).strip() if m and not m.group(1).lstrip().startswith('#') else ''
 name=field('English name') or path.stem
 vertices=[];faces=uv=normals=triangles=0
 for line in lines:
  if line.startswith('v '):vertices.append(tuple(map(float,line.split()[1:4])))
  elif line.startswith('f '):faces+=1;triangles+=len(line.split())-3
  elif line.startswith('vt '):uv+=1
  elif line.startswith('vn '):normals+=1
 if not vertices or not faces:fail.append(path.name);continue
 lo=[min(v[i] for v in vertices) for i in range(3)];hi=[max(v[i] for v in vertices) for i in range(3)]
 dest=OUT/path.name
 if not dest.exists() or hashlib.sha256(dest.read_bytes()).digest()!=hashlib.sha256(data).digest():shutil.copy2(path,dest)
 mtl=re.search(r'^mtllib\s+(.+)$',text,re.M);mtlName=None
 if mtl and (path.parent/mtl.group(1).strip()).is_file():
  materialPath=path.parent/mtl.group(1).strip();mtlName=materialPath.name;shutil.copy2(materialPath,OUT/mtlName)
  for texture in re.findall(r'^map_\w+\s+(.+)$',materialPath.read_text(),re.M):
   texturePath=materialPath.parent/texture.strip()
   if texturePath.is_file():shutil.copy2(texturePath,OUT/texturePath.name)
 parts.append({'id':path.stem,'name':name[:1].upper()+name[1:],'sourceName':name,'system':system(name),'url':'/models/obj/'+path.name,'mtl':('/models/obj/'+mtlName) if mtlName else None,'conceptId':field('Concept ID'),'representationId':field('Representation ID'),'vertices':len(vertices),'triangles':triangles,'hasUV':bool(uv),'hasNormals':bool(normals),'bounds':[lo,hi],'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest()})
lo=[min(p['bounds'][0][i] for p in parts) for i in range(3)];hi=[max(p['bounds'][1][i] for p in parts) for i in range(3)]
origin=[(lo[i]+hi[i])/2 for i in range(3)];scale=4.8/(hi[2]-lo[2])
for p in parts:
 a,b=p['bounds'];c=[(a[i]+b[i])/2 for i in range(3)];d=[b[i]-a[i] for i in range(3)]
 p['center']=[(c[0]-origin[0])*scale,(c[2]-origin[2])*scale,-(c[1]-origin[1])*scale];p['size']=[d[0]*scale,d[2]*scale,d[1]*scale]
systems={s:{'parts':sum(p['system']==s for p in parts),'triangles':sum(p['triangles'] for p in parts if p['system']==s),'bytes':sum(p['bytes'] for p in parts if p['system']==s),'sha256':''} for s in sorted({p['system'] for p in parts})}
manifest={'version':1,'format':'obj','source':'Local BodyParts3D version 4.0 OBJ collection','license':'CC-BY-SA-2.1-JP (embedded file notices)','transform':{'origin':origin,'scale':scale},'parts':parts,'systems':systems,'unreadable':fail,'textureCount':sum(p['hasUV'] for p in parts),'materialCount':sum(bool(p['mtl']) for p in parts)}
(OUT/'manifest.json').write_text(json.dumps(manifest,separators=(',',':')),encoding='utf8')
(OUT/'ATTRIBUTION.md').write_text('''# Local OBJ anatomy attribution

BodyParts3D, (c) The Database Center for Life Science licensed under
Creative Commons Attribution-ShareAlike 2.1 Japan, as stated inside each supplied OBJ.
https://creativecommons.org/licenses/by-sa/2.1/jp/
https://dbarchive.biosciencedbc.jp/en/bodyparts3d/

Original OBJ bytes are retained. VedaShield adds a searchable metadata index,
heuristic navigation categories, display colours and one shared coordinate transform.
System categorization is for navigation and requires anatomical review.
Each source identifier, content hash, vertex count and UV availability is recorded
in manifest.json. Screenshots supplied as design references are not texture maps.
''',encoding='utf8')
print(json.dumps({'files':len(parts),'systems':systems,'uv':manifest['textureCount'],'mtl':manifest['materialCount'],'unreadable':fail,'transform':manifest['transform']},indent=2))
