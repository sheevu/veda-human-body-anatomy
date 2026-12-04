"""Convert source artery, vein and nerve curves to independent named web meshes.
Run with Blender --background Startup.blend --python scripts/export-atlas-curves.py.
Source files are never saved or modified. Restricted components stay excluded.
"""
import bpy,json,re,hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
# Reuse the source-material exporter and its exact skeletal coordinate transform.
code=(ROOT/'scripts/export-atlas-detail.py').read_text().split("index={'source':")[0]
code=code.replace("triangles=sum(len(poly.vertices)-2 for poly in obj.data.polygons)","""if obj.type=='CURVE':
   obj.data.resolution_u=4;obj.data.bevel_resolution=1
   evaluated=obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
   mesh=bpy.data.meshes.new_from_object(evaluated);matrix=obj.matrix_world.copy();old=obj.data
   bpy.data.objects.remove(obj,do_unlink=True);bpy.data.curves.remove(old)
   obj=bpy.data.objects.new(original.name+' web',mesh);scene.collection.objects.link(obj);obj.matrix_world=matrix
  triangles=sum(len(poly.vertices)-2 for poly in obj.data.polygons)""")
code=code.replace("bpy.data.meshes.remove(copied)","bpy.data.meshes.remove(copied) if isinstance(copied,bpy.types.Mesh) else bpy.data.curves.remove(copied)")
exec(compile(code,str(ROOT/'scripts/export-atlas-detail.py'),'exec'))
OUT=ROOT/'public/models/atlas/curves';OUT.mkdir(exist_ok=True)
mapping={'5: Cardiovascular system':'vessels','7: Nervous system & Sense organs':'nervous'}
parts=[]
for o in sorted(bpy.data.objects,key=lambda o:o.name):
 if o.type!='CURVE' or o.name.endswith('.g') or re.search(r'cochle|vestibul|inner ear|labyrinth|tympan',o.name,re.I):continue
 system=next((mapping[c.name] for c in o.users_collection if c.name in mapping),None)
 if not system or o.data.bevel_depth<=0:continue
 name=o.name
 if name.endswith('.l'):name='Left '+name[:-2]
 elif name.endswith('.r'):name='Right '+name[:-2]
 id=system+'-'+hashlib.sha256(o.name.encode()).hexdigest()[:12]
 parts.append({'id':id,'name':name,'sourceName':o.name,'system':system,'bundle':'curves'})
for system in mapping.values():
 items=[p for p in parts if p['system']==system]
 result=export(items,OUT/(system+'.glb'),2500)
 data=(OUT/(system+'.glb')).read_bytes();length=int.from_bytes(data[12:16],'little');doc=json.loads(data[20:20+length])
 for p,node in zip(items,doc['nodes']):
  mesh=doc['meshes'][node['mesh']];acc=doc['accessors'][mesh['primitives'][0]['attributes']['POSITION']];lo,hi=acc['min'],acc['max'];p['center']=[(a+b)/2 for a,b in zip(lo,hi)];p['size']=[b-a for a,b in zip(lo,hi)]
 print('CURVES',system,len(items),result,flush=True)
(OUT/'manifest.json').write_text(json.dumps({'source':manifest['source'],'license':'CC-BY-SA-4.0','parts':parts},indent=2))
print('COMPLETE',len(parts),flush=True)
