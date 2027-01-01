#!/usr/bin/env python3
"""Transform a locally checked-out GTADB CC-BY data snapshot into in-game POIs.
Do not carry over real-world addresses, coordinates, photos or personal details.
"""
import json, sys, pathlib, shutil, math
from collections import Counter
src=pathlib.Path(sys.argv[1])
dst=pathlib.Path(__file__).resolve().parents[1]/"public"
source=json.loads((src/"map/data/6/landmarks.json").read_text())
def category(tags):
    if "#train" in tags or "#airport" in tags or "transportation" in tags or "marina" in tags: return "Transport"
    if set(tags)&{"#landmark","#curiosity","#sculpture","landmark","sculpture","natural","park"}: return "Explore"
    if set(tags)&{"#gym","sports","leisure","events"}: return "Activities"
    if set(tags)&{"#paynspray","#garage","#modshop","#gas"}: return "Vehicles"
    if set(tags)&{"#food","#bar","#fastfood","#streetfood","restaurant","food","hotel"}: return "Food & stay"
    if set(tags)&{"retail","clothes","#convenience","#electronics","#hair","#shoes","#casual","#formal"}: return "Shops"
    return "Landmarks"
pois=[]
for id,v in source.items():
    if len(v)<7 or not isinstance(v[0],str) or not isinstance(v[1],list) or len(v[1])<2: continue
    name=v[0].strip()
    tags=v[6] or []
    if not isinstance(tags,list) or not all(isinstance(t,str) for t in tags): continue
    if not name or name.startswith("?") or "?" in name.split(",")[0]: continue
    if any(t in tags for t in ("unconfirmed","demolished","closed")) or any(t.startswith("//") for t in tags): continue
    x,y=v[1][:2]
    if not all(isinstance(q,(int,float)) and math.isfinite(q) and abs(q)<=16384 for q in (x,y)): continue
    if len(name)>180: continue
    pois.append({"id":id,"name":name,"x":round(x,2),"y":round(y,2),"category":category(tags),"tags":[t for t in tags if not t.startswith(("//","l"))][:10]})
all_tiles=[]
for z in range(5):
    folder=src/"maps/tiles/6/day"/str(z)
    if not folder.exists(): raise SystemExit(f"Missing {folder}")
    dest=dst/"tiles"/str(z)
    dest.mkdir(parents=True,exist_ok=True)
    for file in folder.glob("*.jpg"):
        zz,y,x=map(int,file.stem.split(","))
        if zz!=z: raise ValueError(file)
        shutil.copyfile(file,dest/f"{x}-{y}.jpg")
        all_tiles.append([z,x,y])
shutil.copyfile(src/"LICENSE-DATA",dst/"tiles/LICENSE-DATA.txt")
(dst/"data/landmarks.json").write_text(json.dumps({"meta":{"source":"https://map.gtadb.org","repository":"https://github.com/rolux/gtadb.org","commit":"2bee6faca036aea7dfc95e73bdd91b4d0276148e","licence":"CC BY 4.0","sourceCount":len(source),"filtered":len(pois),"changes":"Converted licensed in-game names/coords/tags; filtered unknown/unconfirmed/closed/demolished; omitted all real-world lookup fields; grouped by category."},"places":pois},separators=(",",":"),ensure_ascii=False))
(dst/"data/tiles.json").write_text(json.dumps(all_tiles,separators=(",",":")))
print("Imported",len(pois),"landmarks,",len(all_tiles),"tiles",Counter(p["category"] for p in pois))
