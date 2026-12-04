import bpy,json
from pathlib import Path
out={'collections':[], 'examples':[]}
for c in bpy.data.collections:
 if c.name.startswith(('1:','3:','4:','5:','6:','7:','8:','9:')): out['collections'].append({'name':c.name,'direct':len(c.objects),'all':len(c.all_objects),'sample':[o.name for o in list(c.all_objects)[:8]]})
for n in ['Long head of biceps femoris.l','Lateral head of triceps brachii.l','Liver']:
 o=bpy.data.objects.get(n)
 if o:out['examples'].append({'name':n,'props':{k:str(o[k])[:500] for k in o.keys()},'attributes':[a.name for a in o.data.attributes]})
Path('output/anatomy-collection-audit.json').write_text(json.dumps(out,indent=2))
