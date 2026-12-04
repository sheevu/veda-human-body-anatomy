"""Preserve source material boundaries; export detailed meshes on demand.
Run with Blender --background Startup.blend --python scripts/export-atlas-detail.py.
Original assets are never modified. Restricted objects remain excluded by manifest.
"""
import bpy, json, struct, hashlib
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'public/models/atlas/enhanced'
OUT.mkdir(parents=True,exist_ok=True)
(OUT/'parts').mkdir(exist_ok=True)
manifest=json.loads((ROOT/'public/models/atlas/manifest.json').read_text())
objects=[bpy.data.objects[p['sourceName']] for p in manifest['parts'] if p['system']=='skeleton']
corners=[o.matrix_world@Vector(c) for o in objects for c in o.bound_box]
lo=Vector([min(v[i] for v in corners) for i in range(3)])
hi=Vector([max(v[i] for v in corners) for i in range(3)])
center=(lo+hi)/2
scale=4.8/(hi.z-lo.z)
scene=bpy.data.scenes.new('Detailed web export');bpy.context.window.scene=scene

def material(name,system):
 n=name.lower()
 if any(x in n for x in ['tendon','ligament','fascia','aponeurosis']): color=[.88,.85,.77,1]
 elif 'vein' in n:color=[.08,.24,.52,1]
 elif 'arter' in n:color=[.62,.065,.085,1]
 elif 'nerve' in n:color=[.7,.53,.17,1]
 else:color={'muscles':[.48,.14,.115,1],'skeleton':[.8,.72,.56,1],'joints':[.5,.68,.65,1],'vessels':[.62,.065,.085,1],'nervous':[.7,.53,.17,1],'viscera':[.39,.13,.17,1],'surface':[.55,.34,.23,1],'lymphatic':[.25,.42,.18,1]}.get(system,[.5,.25,.2,1])
 return {'name':name,'doubleSided':True,'pbrMetallicRoughness':{'baseColorFactor':color,'metallicFactor':0,'roughnessFactor':.55 if system=='muscles' else .66}}

def export(items,path,limit):
 blob=bytearray();doc={'asset':{'version':'2.0','generator':'VedaShield source-material anatomy export'},'scene':0,'scenes':[{'nodes':[]}],'nodes':[],'meshes':[],'materials':[],'buffers':[],'bufferViews':[],'accessors':[]};count=0
 def acc(values,fmt,component,kind,bounds=None):
  blob.extend(b'\0'*(-len(blob)%4));offset=len(blob);blob.extend(struct.pack('<'+fmt*len(values),*values));view=len(doc['bufferViews']);doc['bufferViews'].append({'buffer':0,'byteOffset':offset,'byteLength':len(blob)-offset});a={'bufferView':view,'componentType':component,'count':len(values)//(3 if kind=='VEC3' else 1),'type':kind}
  if bounds:a.update({'min':bounds[0],'max':bounds[1]})
  doc['accessors'].append(a);return len(doc['accessors'])-1
 for p in items:
  original=bpy.data.objects.get(p['sourceName'])
  if not original:continue
  obj=original.copy();obj.data=original.data.copy();scene.collection.objects.link(obj);obj.modifiers.clear()
  triangles=sum(len(poly.vertices)-2 for poly in obj.data.polygons)
  if triangles>limit:
   mod=obj.modifiers.new('Bounded detail','DECIMATE');mod.ratio=limit/triangles;mod.delimit={'MATERIAL'}
  evaluated=obj.evaluated_get(bpy.context.evaluated_depsgraph_get());mesh=evaluated.to_mesh();mesh.calc_loop_triangles();points=[];normals=[]
  normal_matrix=obj.matrix_world.to_3x3().inverted().transposed()
  for v in mesh.vertices:
   pos=(obj.matrix_world@v.co-center)*scale;points.extend((pos.x,pos.z,-pos.y));n=(normal_matrix@v.normal).normalized();normals.extend((n.x,n.z,-n.y))
  minimum=[min(points[i::3]) for i in range(3)];maximum=[max(points[i::3]) for i in range(3)]
  position=acc(points,'f',5126,'VEC3',(minimum,maximum));normal=acc(normals,'f',5126,'VEC3');primitives=[]
  for mat_index in sorted({t.material_index for t in mesh.loop_triangles}):
   indices=[i for t in mesh.loop_triangles if t.material_index==mat_index for i in t.vertices]
   source_mat=original.data.materials[mat_index] if mat_index<len(original.data.materials) else None
   mat=len(doc['materials']);doc['materials'].append(material(source_mat.name if source_mat else p['system'],p['system']))
   primitives.append({'attributes':{'POSITION':position,'NORMAL':normal},'indices':acc(indices,'I',5125,'SCALAR'),'material':mat});count+=len(indices)//3
  doc['meshes'].append({'name':p['id'],'primitives':primitives});doc['nodes'].append({'name':p['id'],'mesh':len(doc['meshes'])-1,'extras':{'atlasId':p['id']}});doc['scenes'][0]['nodes'].append(len(doc['nodes'])-1)
  evaluated.to_mesh_clear();copied=obj.data;bpy.data.objects.remove(obj,do_unlink=True);bpy.data.meshes.remove(copied)
 doc['buffers']=[{'byteLength':len(blob)}];encoded=json.dumps(doc,separators=(',',':')).encode();encoded+=b' '*(-len(encoded)%4);blob.extend(b'\0'*(-len(blob)%4));data=struct.pack('<III',0x46546c67,2,28+len(encoded)+len(blob))+struct.pack('<II',len(encoded),0x4e4f534a)+encoded+struct.pack('<II',len(blob),0x004e4942)+blob;path.write_bytes(data)
 return {'triangles':count,'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest()}


# Only export named organ groups already present in the source manifest.
registry=json.loads((ROOT/'src/anatomy-registry.json').read_text())
source_ids=set().union(*(set(registry['groups'].get(key,[])) for key in ['heart','brain','lungs','liver','kidneys','stomach','intestines','pancreas','thyroid','bladder']))
OUT=ROOT/'public/models/atlas/inspection'
OUT.mkdir(parents=True,exist_ok=True)
index={'source':manifest['source'],'license':manifest['license'],'parts':{},'unavailable':[]}
for p in manifest['parts']:
 if p['id'] not in source_ids:continue
 original=bpy.data.objects.get(p['sourceName'])
 if not original: index['unavailable'].append(p['id']);continue
 triangles=sum(len(poly.vertices)-2 for poly in original.data.polygons)
 existing=json.loads((ROOT/'public/models/atlas/enhanced/index.json').read_text())['parts'].get(p['id'])
 result=existing.copy() if existing and triangles<=existing['triangles'] else export([p],OUT/(p['id']+'.glb'),64000)
 result.update({'sourceTriangles':triangles,'sourceName':p['sourceName'],'url':('/models/atlas/enhanced/parts/' if existing and triangles<=existing['triangles'] else '/models/atlas/inspection/')+p['id']+'.glb','materialSlots':len(original.data.materials)})
 index['parts'][p['id']]=result
 print(p['name'],result['triangles'],flush=True)
(OUT/'index.json').write_text(json.dumps(index,indent=2))
print('INSPECTION COMPLETE',len(index['parts']),flush=True)
