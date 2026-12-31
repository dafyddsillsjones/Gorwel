import unittest
from select_weekly import select

def candidate(i, region, n=3, day="2027-01-02"):
    return dict(id=str(i),region=region,eventDate=day,verified=True,country=str(i),category=str(i),sources=[dict(origin=str(j),verified=True,url="https://example.org/"+str(j)) for j in range(n)])

class SelectionTests(unittest.TestCase):
    def test_complete(self):
        result=select(dict(weekEnding="2027-01-03",candidates=[candidate(i,r) for i,r in enumerate(["nz","uk","world","world","world","world"])]))
        self.assertTrue(result["complete"])
        self.assertEqual([c["region"] for c in result["selected"]],["nz","uk","world","world","world"])
    def test_insufficient(self):
        result=select(dict(weekEnding="2027-01-03",candidates=[candidate(1,"nz",2),candidate(2,"uk",3,"2026-12-20"),candidate(3,"world")]))
        self.assertFalse(result["complete"])
        self.assertEqual(len(result["selected"]),1)

if __name__=="__main__": unittest.main()
