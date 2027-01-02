import unittest
from followup import experiment as e

class Tests(unittest.TestCase):
    def test_heldout_and_validation_disjoint(self):
        self.assertEqual(len(set(e.HELDOUT)),40)
        self.assertFalse(set(e.VALIDATION)&set(e.HELDOUT))
        self.assertFalse(set(e.HELDOUT)&set(range(1000,1020)))
    def test_routing_budget(self):
        result=e.routing(31100,.5,[.5]*10)
        for budget,arms in result["policies"].items():
            for arm in arms.values():
                self.assertEqual(arm["calls"],int(budget))
                self.assertEqual(arm["reserved_nodes"],64*int(budget))
                self.assertLessEqual(arm["visited_nodes"],arm["reserved_nodes"])
                self.assertEqual(arm["fast_evaluations"],120)
            self.assertGreaterEqual(arms["oracle"]["accuracy"],arms["confidence"]["accuracy"])
        self.assertEqual(result["always_slow"]["accuracy"],1.)
    def test_transfer_unseen_and_rules(self):
        for shift in ("skin","rule","sham"):
            r=e.transfer(31101,shift)
            self.assertFalse(set(r["train"])&set(r["exam"]))
            self.assertEqual(set(r["train"]),set(r["feedback"]))
            self.assertEqual(len(r["exam"]),16)
            self.assertEqual(len(r["metrics"]["scratch"]["curve"]),17)
            if shift=="skin":
                self.assertEqual(tuple(x&31 for x in r["source_rule"]),tuple(x&31 for x in r["target_rule"]))
            if shift=="sham":
                self.assertEqual(r["source_rule"],r["target_rule"])
            self.assertEqual(r["metrics"]["frozen"]["curve"][0],r["metrics"]["frozen"]["curve"][-1])
    def test_stationary_sham(self):
        ts,obs,flips=e.stream(31102,0.,.15)
        self.assertEqual(len(set(ts)),1)
        self.assertFalse(flips)
        self.assertEqual(len(obs),1200)
        self.assertTrue(all(v["adaptation_lag"]==0 for v in e.revision(31102,0.,.15)["metrics"].values()))
    def test_hmm(self):
        h=e.HMM(.01,.1)
        self.assertEqual(h.belief,.5)
        h.update(1)
        self.assertAlmostEqual(h.belief,.892)
        self.assertEqual(h.predict(),1)
    def test_stable_seed(self):
        self.assertEqual(e.transfer(31103,"rule"),e.transfer(31103,"rule"))

if __name__=="__main__":
    unittest.main()
