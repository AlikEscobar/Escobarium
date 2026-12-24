"""Offline checks for maps, telemetry naming and persistent, planet-fixed records."""
from pathlib import Path
import math, json, tempfile, unittest
from datetime import datetime, timezone
import trails, peilung as p

class WorldTests(unittest.TestCase):
    def test_map_inventory(self):
        src=(trails.root/'worlds.js').read_text('utf8')
        worlds,sites=[json.loads(line.split('=',1)[1][:-1]) for line in src.splitlines()]
        self.assertEqual(set(worlds),set(sites))
        self.assertEqual(set(worlds),set(p.BODIES))
        self.assertEqual(26,sum(w['mode']=='relief' for w in worlds.values()))
        for body,w in worlds.items():
            with self.subTest(body=body):
                self.assertEqual(p.detected(dict(ids=w['code'],ort=w['system'])),body)
                self.assertEqual(p.detected(dict(ort=w['name'])),body)
                if w['mode']=='relief':
                    b=(trails.root/'maps'/(w['key']+'.webp')).read_bytes()
                    self.assertEqual(b[8:12],b'WEBP')
                    self.assertTrue(sites[body])
                for name,x,y,category in sites[body]:
                    self.assertTrue(name and abs(x)<=180 and abs(y)<=90)
    def test_hierarchy(self):
        self.assertEqual(p.detected(dict(ort='Stanton / Crusader / Yela')), 'Yela')
        self.assertEqual(p.detected(dict(ort='Pyro / Pyro V / Vuur')), 'Vuur')
        self.assertEqual(p.detected(dict(ids='nyx1')), 'Nyx I')
        self.assertEqual(p.detected(dict(ort='Nyx / Nyx Ⅰ')), 'Nyx I')
        self.assertEqual(p.detected(dict(ort='Pyro / Pyro VI')), 'Terminus')
        for d in [dict(ort='Yela / Lyria'),dict(ort='Nyx / Terminus'),dict(ort='Nyx II'),
                  dict(ort='Terminus',qt=True),dict(ort='Nyx I Gateway'),dict(ort='Ruin Station')]:
            self.assertIsNone(p.detected(d))
    def fix(self,body,lon,lat,secs):
        sys,a,b,c,r,h=p.BODIES[body]
        phi=math.radians(lat)
        angle=math.radians(lon+trails.offsets.get(body,0)+(secs*.1/h if h else 0))
        time=datetime.fromtimestamp(1577836800+secs,timezone.utc).isoformat()
        return dict(body=body,system=sys,quelle='Auto',zeit=time,radial=0,hoehe=0,kurs=0,
                    x=a+r*math.cos(phi)*math.cos(angle),y=b+r*math.cos(phi)*math.sin(angle),z=c+r*math.sin(phi))
    def test_body_frame(self):
        for n in p.BODIES:
            with self.subTest(name=n):
                a=self.fix(n,179.987,-21,0)
                b=self.fix(n,179.987,-21,550070)
                self.assertAlmostEqual(trails.geo(b)['lon'],179.987,6)
                self.assertAlmostEqual(trails.geo(b)['lat'],-21,6)
                self.assertLess(p.solve(b,a)['distance'],.001)
                track=p.Track(a)
                track.step(dict(kurs=0,hoehe=0,vertikal=0,tempo=60),.5)
                self.assertAlmostEqual(track.guide(b,dict(kurs=0),.5)['path'],30)
    def test_landing_or_missing_frames(self):
        t=p.Track(self.fix('Terminus',170,-3,10000000))
        d=dict(kurs=0,hoehe=0,tempo=99,vertikal=0,landed=True)
        t.step(d,.4)
        self.assertEqual(t.path,0)
        t.step(d,1.3)
        self.assertTrue(t.reason)
    def test_seam(self):
        a,b=[self.fix('Fuego',x,0,500) for x in (179.9,-179.9)]
        self.assertAlmostEqual(p.solve(a,b)['bearing'],90,4)
        self.assertAlmostEqual(p.solve(a,b)['distance'],p.BODIES['Fuego'][4]*math.radians(.2),4)
    def test_nyx_requires_reference(self):
        self.assertNotIn('Nyx I',trails.offsets)
        self.assertIn('Terminus',trails.offsets)
        self.assertEqual(set(p.BODIES)-set(trails.offsets),{'Nyx I','Pyro5'})

class StorageTests(unittest.TestCase):
    def setUp(self):
        d=tempfile.TemporaryDirectory()
        self.addCleanup(d.cleanup)
        self.file=Path(d.name)/'path.db'
        self.h=trails.History(self.file)
    def tearDown(self):
        self.h.db.close()
    def test_restart(self):
        self.h.record({'name':'Terminus','lon':165,'lat':1},True,0)
        self.h.record({'name':'Terminus','lon':165.1,'lat':1},False,490)
        self.h.record({'name':'Nyx I','lon':-30,'lat':39},True,0)
        self.h.record({'name':'Terminus','lon':50,'lat':0},True,0)
        before=self.h.summary('Terminus')
        self.h.db.close()
        self.h=trails.History(self.file)
        self.assertEqual(self.h.summary('Terminus'),before)
        self.assertEqual(before[2:],[3,490])
        saved=self.h.action(dict(world='Terminus',trail='read'))
        self.assertEqual([x[2] for x in saved['points']],[3,0,3])
        self.assertEqual(self.h.summary('Nyx I')[2],1)
        tail=self.h.action(dict(world='Terminus',trail='read',after=2,generation=0))
        self.assertEqual(tail['points'],[(50,0,3,0)])
    def test_import_clear_stale_request(self):
        n='Terminus'
        self.h.store(n,[[1,2,0,5],[2,2,0,888]])
        rev=self.h.summary(n)[:2]
        self.h.store(n,[[15,20,1,700]])
        self.assertEqual(self.h.action(dict(world=n,trail='clear',rev=rev)),dict(error='changed'))
        self.assertEqual(self.h.summary(n)[2:],[3,888])
        self.h.action(dict(world=n,trail='clear',rev=self.h.summary(n)[:2]))
        self.assertEqual(self.h.summary(n),[1,0,0,0])
        self.h.store(n,[[35,26,0,1500]])
        data=self.h.action(dict(world=n,trail='read',after=3,generation=0))
        self.assertEqual(data['points'],[(35,26,2,0)])
    def test_reject_bad_import(self):
        for v in ([181,89,0,5],[0,91,3,0],[0,0,8,2],[0,0,1,-1],[0,math.nan,0,5],[True,1,0,0]):
            with self.assertRaises(ValueError):self.h.store('Nyx I',[[1,2,3,0],v])
        self.assertEqual(self.h.summary('Nyx I')[2],0)
if __name__=='__main__':unittest.main()
