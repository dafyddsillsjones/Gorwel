import unittest
from select_weekly import select

def fixture():
    regions = ["nz"]*2 + ["uk"]*2 + ["world"]*6
    candidates = [dict(id=str(i), region=r, eventDate="2027-01-02", verified=True,
        country=str(i), category=str(i), title="Fixture", importance=2,
        importanceReason="Fixture rationale", constructiveAngle="Fixture response",
        constructiveEvidence="Fixture evidence",
        sources=[dict(origin=str(j), verified=True, url="https://example.org/"+str(j), evidence="Fixture evidence") for j in range(3)])
        for i,r in enumerate(regions)]
    return dict(schemaVersion=2, weekEnding="2027-01-03",
        coverage=[dict(region=r, stage="major-events", status="success", query=str(j), urls=["https://example.org"], findings="Fixture") for r in ("nz","uk","world") for j in range(2)],
        reviewedEvents=[dict(id=c["id"],region=c["region"],event="Fixture",reason="Fixture",decision="candidate",urls=["https://example.org"]) for c in candidates],
        candidates=candidates)

class SelectionTests(unittest.TestCase):
    def test_complete(self):
        result=select(fixture())
        self.assertTrue(result["complete"])
        self.assertEqual([c["region"] for c in result["selected"]],["nz","uk","world","world","world"])
    def test_no_broad_research(self):
        d=fixture(); d["coverage"]=[]
        self.assertFalse(select(d)["complete"])
    def test_missing_rationale(self):
        d=fixture(); del d["candidates"][0]["constructiveEvidence"]
        self.assertFalse(select(d)["complete"])
    def test_duplicate_sources(self):
        d=fixture(); c=d["candidates"][0]; c["sources"][1]["origin"]=c["sources"][0]["origin"]
        self.assertFalse(select(d)["complete"])
    def test_old_event(self):
        d=fixture(); d["candidates"][0]["eventDate"]="2026-12-20"
        self.assertFalse(select(d)["complete"])
    def test_missing_review(self):
        d=fixture(); d["reviewedEvents"].pop()
        self.assertFalse(select(d)["complete"])
    def test_significance_first(self):
        d=fixture(); d["candidates"][1]["importance"]=3; d["candidates"][1]["eventDate"]="2026-12-28"
        self.assertEqual(select(d)["selected"][0]["id"],"1")
    def test_no_candidates(self):
        d=fixture(); d["candidates"]=[]
        self.assertFalse(select(d)["complete"])
if __name__=="__main__": unittest.main()
