import unittest
import sys
from tritcore import *
from train_reference import fit

class CoreTest(unittest.TestCase):
    def test_features(self):
        self.assertEqual(features([0,0,0],1,0,1),[-1,-1,-1,-1,-1,0,-1,-1,-1])
    def test_quant(self):
        for mode in MODES:
            q=quantize([1,-1,0],mode)
            self.assertEqual(list(row_values(q)),[1,-1,0])
            self.assertEqual(pack_rows([q])[:4],b"TCW1")
            self.assertEqual(unpack_rows(pack_rows([q])),[q])
    def test_train_reproducible(self):
        records=[{"p":[0,0,i],"n":1,"r":0,"label":str(i%2),"split":"train" if i<4 else "test"} for i in range(6)]
        d={"format":"TC-LLS-DATA-1","records":records}
        self.assertEqual(fit(d),fit(d))
        _,_,models=fit(d)
        for blob in models.values():
            self.assertTrue(all(row[1]==84 for row in unpack_rows(blob)))
    def test_native(self):
        if not NATIVE: self.skipTest("no native library")
        n=Native(NATIVE)
        x=features([0,0,0],1,0,1)
        for mode in MODES:
            q=quantize([1,-1,0]*3,mode)
            self.assertAlmostEqual(n.project(q,[0,0,0],1,0,1),sum(a*b for a,b in zip(row_values(q),x)))
NATIVE=sys.argv.pop(1) if len(sys.argv)>1 else None
if __name__=="__main__":unittest.main()
