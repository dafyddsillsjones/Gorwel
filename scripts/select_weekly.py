"""Validate recorded editorial evidence and select candidates on the test branch."""
import json
import sys
from collections import Counter
from datetime import date
from itertools import combinations
from pathlib import Path
from urllib.parse import urlparse

RULES = Path(__file__).resolve().parents[1] / "editorial" / "rules.json"

def nonempty(x):
    return isinstance(x, str) and bool(x.strip())

def weburl(x):
    return nonempty(x) and urlparse(x).scheme == "https" and bool(urlparse(x).netloc)

def select(data, rules=None):
    rules = rules or json.loads(RULES.read_text())
    targets, quotas = rules["candidateTargets"], rules["editionCounts"]
    regions = tuple(quotas)
    end = date.fromisoformat(data["weekEnding"])
    blockers, rejected = [], []
    if data.get("schemaVersion") != rules["schemaVersion"]:
        blockers.append("Wrong candidate schema")
    coverage = data.get("coverage", [])
    reviewed = data.get("reviewedEvents", [])
    for region in regions:
        broad = {x["query"].strip().casefold() for x in coverage
                 if x.get("region") == region and x.get("stage") == "major-events"
                 and x.get("status") == "success" and nonempty(x.get("query"))
                 and any(weburl(u) for u in x.get("urls", []))
                 and nonempty(x.get("findings"))}
        if len(broad) < rules["minimumBroadSearchesPerRegion"]:
            blockers.append(f"{region}: insufficient recorded broad news research")
    longlist = {}
    for x in data.get("longlist", []):
        try:
            age = (end - date.fromisoformat(x["eventDate"])).days
        except (ValueError, TypeError, KeyError):
            age = -1
        if (nonempty(x.get("id")) and x.get("region") in regions
            and nonempty(x.get("event")) and 0 <= age < rules["windowDays"]
            and any(weburl(u) for u in x.get("urls", []))):
            if x["id"] in longlist:
                blockers.append(f"Duplicate longlist ID: {x['id']}")
            longlist[x["id"]] = x
        else:
            blockers.append("Incomplete or out-of-window longlist event")
    long_counts = Counter(x["region"] for x in longlist.values())
    for region, target in rules["longlistTargets"].items():
        if long_counts[region] < target:
            blockers.append(f"{region}: {long_counts[region]}/{target} longlist events")
    reviews = {}
    for x in reviewed:
        if (nonempty(x.get("id")) and x.get("region") in regions
            and nonempty(x.get("event")) and nonempty(x.get("reason"))
            and x.get("decision") in ("candidate", "rejected")
            and any(weburl(u) for u in x.get("urls", []))):
            if x["id"] in reviews:
                blockers.append(f"Duplicate review ID: {x['id']}")
            reviews[x["id"]] = x
        else:
            blockers.append("Incomplete event review")
    for cid, x in longlist.items():
        if cid not in reviews or reviews[cid]["region"] != x["region"]:
            blockers.append(f"Missing matching review for longlist event: {cid}")
    for cid, x in reviews.items():
        if cid not in longlist:
            blockers.append(f"Review outside longlist: {cid}")
    valid = []
    ids = Counter(c.get("id") for c in data.get("candidates", []))
    excluded = set(rules["excludedOrigins"])
    for c in data.get("candidates", []):
        cid = c.get("id")
        reason = None
        review = reviews.get(cid, {})
        try:
            age = (end - date.fromisoformat(c["eventDate"])).days
        except (ValueError, TypeError, KeyError):
            age = -1
        origins = {s["origin"].strip().casefold() for s in c.get("sources", [])
                   if s.get("verified") is True and nonempty(s.get("origin"))
                   and s["origin"].strip().casefold() not in excluded
                   and weburl(s.get("url")) and nonempty(s.get("evidence"))}
        if not nonempty(cid) or ids[cid] != 1: reason = "Missing or duplicate ID"
        elif c.get("verified") is not True or c.get("region") not in regions: reason = "Not verified or invalid region"
        elif cid not in longlist or longlist[cid]["region"] != c["region"] or longlist[cid]["eventDate"] != c.get("eventDate"): reason = "Missing matching longlist event"
        elif review.get("decision") != "candidate" or review.get("region") != c["region"]: reason = "Missing matching event review"
        elif not 0 <= age < rules["windowDays"]: reason = "Outside date window"
        elif len(origins) < rules["minimumIndependentOrigins"]: reason = "Insufficient independently originated evidence"
        elif type(c.get("importance")) is not int or c["importance"] not in (1, 2, 3): reason = "Missing importance score"
        elif not all(nonempty(c.get(k)) for k in ("title", "country", "category", "importanceReason", "constructiveAngle", "constructiveEvidence")): reason = "Missing editorial rationale or evidence"
        elif c.get("importance") < 2: reason = "Below public-significance threshold"
        if reason:
            rejected.append({"id": cid, "reason": reason})
            continue
        # Significance dominates source count and freshness.
        score = 100*c["importance"] + 4*min(len(origins), 6) + (6-age)
        valid.append((score, c))
    valid.sort(key=lambda x: (-x[0], x[1]["id"]))
    counts = Counter(c["region"] for _, c in valid)
    for region, target in targets.items():
        if counts[region] < target:
            blockers.append(f"{region}: {counts[region]}/{target} eligible candidates")
    valid_ids = {c["id"] for _, c in valid}
    for cid, x in reviews.items():
        if x["decision"] == "candidate" and cid not in valid_ids:
            blockers.append(f"Accepted review without eligible candidate: {cid}")
    shortlist = [entry for region, target in targets.items()
                 for entry in [v for v in valid if v[1]["region"] == region][:target]]
    selected = []
    for region in ("nz", "uk"):
        selected += [c for _, c in shortlist if c["region"] == region][:quotas[region]]
    world = [(s,c) for s,c in shortlist if c["region"] == "world"]
    n = min(quotas["world"], len(world))
    if n:
        best = max(combinations(world,n), key=lambda group: sum(s for s,c in group)
                   + 2*len({c["category"] for s,c in group}) + 2*len({c["country"] for s,c in group}))
        selected += [c for _,c in best]
    complete = not blockers and len(selected) == sum(quotas.values())
    return {"weekEnding": data["weekEnding"], "selected": selected, "complete": complete,
            "eligibleCounts": {r: counts[r] for r in regions}, "longlistCounts": {r: long_counts[r] for r in regions},
            "shortlist": [c for _, c in shortlist], "blockers": blockers,
            "rejected": rejected, "rulesVersion": rules["schemaVersion"]}

if __name__ == "__main__":
    data = json.loads(Path(sys.argv[1]).read_text())
    result = select(data)
    Path(sys.argv[2]).write_text(json.dumps(result, ensure_ascii=False, indent=2)+"\n")
    print("Selected", len(result["selected"]), "of 5; complete:", result["complete"])
