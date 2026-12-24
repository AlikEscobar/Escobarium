import unittest,peilung as p
class Places(unittest.TestCase):
    def row(self,b,loc,ids=''):
        return dict(body=b,system=p.BODIES[b][0],ort=loc,ids=ids,quelle='Auto',radial=100)
    def test_moons(self):
        for moon,parent in p.PARENT.items():
            if moon not in p.BODIES:continue
            for path in [parent,parent+' / '+moon,moon+' / '+parent]:
                with self.subTest(path=path):
                    self.assertFalse(p.ground_issue(self.row(moon,path)))
    def test_gate(self):
        self.assertFalse(p.ground_issue(self.row('Yela','Stanton / Crusader / Yela / Pyro Gateway','Pyro_jump')))
    def test_other_moon(self):
        self.assertEqual(p.ground_issue(self.row('Yela','Stanton / Crusader / Daymar')),p.MISMATCH)
    def test_other_system(self):
        self.assertEqual(p.ground_issue(self.row('Yela','Nyx / unknown')),p.MISMATCH)
    def test_parent_not_child(self):
        self.assertEqual(p.ground_issue(self.row('Hurston','Stanton / Hurston / Arial')),p.MISMATCH)
    def test_station(self):
        self.assertTrue(p.ground_issue(self.row('Daymar','Crusader / Daymar / Station')))
    def test_tracking(self):
        t=p.Track(dict(self.row('Yela','Stanton / Crusader / Yela'),x=-19022603799,y=-2613996152,z=0,hoehe=0,kurs=0))
        self.assertFalse(t.reason)
        t.step(dict(ort='Stanton / Crusader / Yela',tempo=100,kurs=0,vertikal=0,hoehe=0),.5)
        self.assertEqual(t.path,50)
