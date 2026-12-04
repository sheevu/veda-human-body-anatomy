import bpy,json
from pathlib import Path
out={'source':bpy.data.filepath,'objects':len(bpy.data.objects),'meshes':sum(o.type=='MESH' for o in bpy.data.objects),'curves':sum(o.type=='CURVE' for o in bpy.data.objects),'armatures':sum(o.type=='ARMATURE' for o in bpy.data.objects),'images':[{'name':i.name,'size':list(i.size),'packed':bool(i.packed_file)} for i in bpy.data.images],'actions':[a.name for a in bpy.data.actions],'collections':[c.name for c in bpy.data.collections],'materials':[m.name for m in bpy.data.materials]}
Path('output/biomechanics-audit.json').write_text(json.dumps(out,indent=2),encoding='utf8')
print(json.dumps({k:v for k,v in out.items() if k not in ['collections','materials']},indent=2))
