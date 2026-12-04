import bpy,json
from pathlib import Path
summary={'images':[{'name':i.name,'size':list(i.size),'packed':bool(i.packed_file)} for i in bpy.data.images], 'materials':[],'meshes':[]}
for name in ['Long head of biceps femoris.l','Lateral head of triceps brachii.l','Liver','Heart','Pancreas']:
 o=bpy.data.objects.get(name)
 if o: summary['meshes'].append({'name':o.name,'vertices':len(o.data.vertices),'polygons':len(o.data.polygons),'uv':len(o.data.uv_layers),'materials':[m.name if m else None for m in o.data.materials]})
for m in list(bpy.data.materials)[:30]:
 summary['materials'].append({'name':m.name,'nodes':[{'name':n.name,'type':n.type} for n in m.node_tree.nodes] if m.node_tree else []})
Path('output/anatomy-source-audit.json').write_text(json.dumps(summary,indent=2))
