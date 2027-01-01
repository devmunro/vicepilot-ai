"""Dissolve licensed GTADB administrative polygons without changing source vertices."""
import json,sys,collections,hashlib
from pathlib import Path
source=Path(sys.argv[1]);raw=source.read_bytes();d=json.loads(raw)
i=d['fields'].index('administrative_area_level_2')
edges=collections.defaultdict(collections.Counter);counts=collections.Counter()
for p in d['pieces']:
 if p['properties'][i] is None:continue
 name=d['strings'][p['properties'][i]];counts[name]+=1
 for polygon in p['polygons']:
  for ring in polygon:
   for a,b in zip(ring,ring[1:]+ring[:1]):
    if a!=b:edges[name][tuple(sorted((a,b)))]+=1
counties=[]
for name,segments in sorted(edges.items()):
 graph=collections.defaultdict(list)
 for (a,b),count in segments.items():
  assert count in (1,2),(name,a,b,count)
  if count==1:graph[a].append(b);graph[b].append(a)
 assert all(len(to)==2 for to in graph.values()),name
 pending=set(graph);rings=[]
 while pending:
  start=min(pending);ring=[start];previous=None;node=start
  while True:
   nxt=next(x for x in sorted(graph[node]) if x!=previous)
   if nxt==start:break
   assert nxt not in ring
   ring.append(nxt);previous,node=node,nxt
  pending.difference_update(ring);rings.append([d['nodes'][j] for j in ring])
 pts=[pt for r in rings for pt in r]
 counties.append({'name':name,'pieces':counts[name],'rings':rings,'bounds':[min(x for x,y in pts),min(y for x,y in pts),max(x for x,y in pts),max(y for x,y in pts)]})
assert len(counties)==5
out={'source':'https://github.com/rolux/gtageolib/blob/main/data/geocoding.json','attribution':'GTADB.ORG and all contributors, CC BY 4.0','license':'https://creativecommons.org/licenses/by/4.0/','sourceSha256':hashlib.sha256(raw).hexdigest(),'method':'Exact shared edge cancellation; dissolved county pieces; no invented boundaries. Community data, not official Rockstar survey.','counties':counties}
Path('public/data/counties.json').write_text(json.dumps(out,separators=(',',':'))+'\n')
