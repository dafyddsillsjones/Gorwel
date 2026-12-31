"""Select verified weekly candidates without modifying the live edition."""
import json, sys
from datetime import date, timedelta
from pathlib import Path
from itertools import combinations

def select(data):
    end=date.fromisoformat(data["weekEnding"])
    valid=[]
    for c in data["candidates"]:
        if c.get("verified") is not True or c.get("region") not in ("nz","uk","world"): continue
        sources=c.get("sources",[])
        origins={s["origin"].strip().lower() for s in sources if s.get("verified") is True and s.get("origin") and s.get("url","").startswith("https://")}
        if len(origins)<3: continue
        age=(end-date.fromisoformat(c["eventDate"])).days
        if not 0<=age<=6: continue
        score=4*min(len(origins),6)+(6-age)
        valid.append((score,c))
    valid.sort(key=lambda x:(-x[0],x[1]["id"]))
    selected=[]
    for region in ("nz","uk"):
        group=[c for _,c in valid if c["region"]==region]
        if group: selected.append(group[0])
    world=[(s,c) for s,c in valid if c["region"]=="world"][:30]
    n=min(3,len(world))
    if n:
        best=max(combinations(world,n),key=lambda group:sum(s for s,c in group)+2*len({c.get("category") for s,c in group})+2*len({c.get("country") for s,c in group}))
        selected.extend(c for _,c in best)
    return {"weekEnding":data["weekEnding"],"selected":selected,"complete":len(selected)==5}

if __name__=="__main__":
    data=json.loads(Path(sys.argv[1]).read_text())
    result=select(data)
    Path(sys.argv[2]).write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n")
    print("Selected",len(result["selected"]),"of 5")
