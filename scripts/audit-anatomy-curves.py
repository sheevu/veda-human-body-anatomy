import bpy,json
from pathlib import Path
out=[]
for c in bpy.data.collections:
 if c.name.startswith(('5:','7:')):
  from collections import Counter
  out.append({'collection':c.name,'types':dict(Counter(o.type for o in c.objects)),'curves':[{'name':o.name,'bevel':o.data.bevel_depth,'splines':len(o.data.splines)} for o in c.objects if o.type=='CURVE'][:12]})
Path('output/anatomy-curves.json').write_text(json.dumps(out,indent=2))
