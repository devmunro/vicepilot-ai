"""Extract source-backed named area extents from GTADB gtageolib geocoding JSON."""
from pathlib import Path
import sys,json,hashlib,collections
raw=Path(sys.argv[1]).read_bytes();d=json.loads(raw)
fields={'colloquial_area','locality','administrative_area_level_3','sublocality_level_1','neighborhood'}
county_i=d['fields'].index('administrative_area_level_2')
areas=collections.defaultdict(lambda:{'points':[],'counties':set(),'fields':set()})
for p in d['pieces']:
 for i,f in enumerate(d['fields']):
  if f not in fields or p['properties'][i] is None:continue
  name=d['strings'][p['properties'][i]];t=areas[name];t['fields'].add(f)
  if p['properties'][county_i] is not None:t['counties'].add(d['strings'][p['properties'][county_i]])
  t['points'].extend(d['nodes'][j] for polygon in p['polygons'] for ring in polygon for j in ring)
out=[]
for name,t in sorted(areas.items()):
 pts=t['points']
 if pts:out.append({'name':name,'counties':sorted(t['counties']),'fields':sorted(t['fields']),'bounds':[min(x for x,y in pts),min(y for x,y in pts),max(x for x,y in pts),max(y for x,y in pts)]})
Path('public/data/areas.json').write_text(json.dumps({'source':'https://github.com/rolux/gtageolib/blob/main/data/geocoding.json','attribution':'GTADB.ORG and all contributors, CC BY 4.0','sourceSha256':hashlib.sha256(raw).hexdigest(),'method':'Bounding extents of exact sourced polygons, not invented markers or county boundary estimates.','areas':out},separators=(',',':'))+'\n')
