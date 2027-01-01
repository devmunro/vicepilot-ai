"""Import factual community POIs only, preserving attribution. No image downloads."""
import json, hashlib, math, pathlib, urllib.request, re
ROOT=pathlib.Path(__file__).resolve().parents[1]
URL="https://gta6help.com/map/data/places.json"
with urllib.request.urlopen(URL,timeout=60) as res: feed=json.load(res)
if "CC BY 4.0" not in feed.get("license_name","") and "creativecommons.org/licenses/by/4.0" not in feed.get("license",""):
    raise ValueError("Unexpected licence")
activities_path=ROOT/"public/data/activities.json"
existing=json.loads(activities_path.read_text())
# Only import granular feeds that add useful coverage; otherwise use the existing catalogue.
desired={"contact-cars":"vehicle","standout-vehicles":"vehicle","illegal-operations":"gang","criminal-compounds":"gang","meditations":"meditation","kenton-relics":"treasure","kenton-treasures":"treasure","gas-stations":"shop","ev-chargers":"shop","rare-animals":"hunting","contacts":"event","arcade":"arcade","shooting-ranges":"range","banks":"bank","underwater":"underwater","safes":"safe","race-challenges":"race","race":"race","races":"race","fishing":"fishing","basketball":"hoop","stunt-jumps":"stunt","hidden-packages":"package"}
colors={"vehicle":"#f4a4e8","gang":"#f0ad76","shop":"#95e6bd","meditation":"#f4cc82","treasure":"#e8bb79","hunting":"#b9d788","event":"#a6c8fd","range":"#eda5a4"}
group={"vehicle":"Vehicles","gang":"Crime","shop":"Places","meditation":"Collectibles","treasure":"Collectibles","hunting":"Wildlife","event":"Activities","range":"Activities","race":"Activities","bank":"Crime","safe":"Collectibles","underwater":"Collectibles","arcade":"Activities","hoop":"Activities","stunt":"Activities","package":"Collectibles","fishing":"Wildlife"}
categories={l["id"]:l for l in existing["layers"]}
bylayer={}
for rec in existing["places"]: bylayer.setdefault(rec["layer"],[]).append(rec)
def legal_url(url):
    return url if isinstance(url,str) and url.startswith("https://gta6help.com/") else None
extra={}
for rec in feed["items"]:
    source_cat=rec.get("category"); layer=desired.get(source_cat)
    if not layer: continue
    if not all(isinstance(rec.get(k),(int,float)) and math.isfinite(rec[k]) and abs(rec[k])<=16384 for k in ["x","y"]): continue
    if not isinstance(rec.get("name"),str) or not isinstance(rec.get("key"),str): continue
    # Stable category membership uses the source key; overlay on an existing nearby same-layer POI instead of creating duplicate progress.
    candidates=bylayer.get(layer,[])
    match=min(candidates,key=lambda p:math.hypot(p["x"]-rec["x"],p["y"]-rec["y"]),default=None)
    if match and math.hypot(match["x"]-rec["x"],match["y"]-rec["y"])>18:
        # A unique exact name within 200 m is the same reported object, not another completion.
        norm=lambda name: re.sub(r"[^a-z0-9]","",name.lower())
        named=[p for p in candidates if norm(p["name"])==norm(rec["name"]) and math.hypot(p["x"]-rec["x"],p["y"]-rec["y"])<=200]
        match=named[0] if len(named)==1 else None
    if match and match["id"] not in extra:
        identity=match["id"]; name=match["name"]; x=match["x"]; y=match["y"]
    elif match and match["id"] in extra and extra[match["id"]]["feedKey"]==rec["key"]: continue
    else:
        identity="H-"+hashlib.sha256(rec["key"].encode()).hexdigest()[:20];name=rec["name"];x=rec["x"];y=rec["y"]
    old=extra.get(identity,{})
    tags=[str(v)[:180] for v in [rec.get("name"),rec.get("categoryName"),rec.get("area"),rec.get("near"),rec.get("note")] if v]
    old.update({"id":identity,"feedKey":rec["key"],"name":name,"x":x,"y":y,"layer":layer,"type":rec["categoryName"],"category":{"vehicle":"Vehicles","shop":"Shops","hunting":"Explore","treasure":"Explore"}.get(layer,"Activities"),"tags":tags,"source":"gta6help","sourceUrl":legal_url(rec.get("mapUrl")),"photoLink":legal_url(rec.get("photoUrl")),"verification":rec.get("verification"),"sourceCategory":source_cat,"area":rec.get("area"),"sourceCoordinates":[rec["x"],rec["y"]]})
    extra[identity]=old
out={"source":URL,"attribution":feed.get("attribution"),"license":"https://creativecommons.org/licenses/by/4.0/","lastChecked":feed.get("lastChecked"),"layers":[{"id":"help:"+cat,"name":next(p["type"] for p in extra.values() if p["sourceCategory"]==cat),"group":group[layer],"colour":colors.get(layer,"#eac789"),"parent":layer} for cat,layer in desired.items() if any(p["sourceCategory"]==cat for p in extra.values())],"places":list(extra.values())}
(ROOT/"public/data/voice-locations.json").write_text(json.dumps(out,ensure_ascii=False,separators=(",",":"))+"\n")
print(f"Imported {len(extra)} records; {sum(k.startswith('H-') for k in extra)} supplementary locations, {sum(k.startswith('O-') for k in extra)} overlays.")
