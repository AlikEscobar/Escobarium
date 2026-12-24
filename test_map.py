from unittest import TestCase
from unittest.mock import patch
from pathlib import Path
import math,json
import trails, peilung as p, maptargets as mt, hud

def mark(body,lon,lat):
    return {'body':body,'map':{'lon':lon,'lat':lat}}

class MapAnchors(TestCase):
    def test_roundtrip(self):
        for body in p.BODIES.keys()-{'Crusader','Pyro5'}:
            for correction in (0,-122.125):
                with self.subTest(body=body,offset=correction), patch.dict(trails.prefs,{body:correction}):
                    for dt in ('2026-12-24T11:24:59+01:00','2027-01-03T02:25:19+01:00'):
                        t=mark(body,-178.442,-25.5)
                        pos=mt.project(t,dict(body=body,zeit=dt))
                        geo=trails.geo(pos)
                        self.assertAlmostEqual((geo['lon']+correction+180)%360-180,-178.442,6)
                        self.assertAlmostEqual(geo['lat'],-25.5,6)
                        self.assertEqual(t,mark(body,-178.442,-25.5))
    def test_no_height(self):
        for body in ('Terminus','Fuego','Daymar'):
            r=mt.project(mark(body,179.1,0),dict(body=body,zeit='2026-12-24T00:00:00Z'))
            r.update(system=p.BODIES[body][0],quelle='Auto',hoehe=0,kurs=60)
            g=mt.guide(p.Track(r),mark(body,-179.9,0),dict(kurs=60),2)
            self.assertAlmostEqual(g['distance'],math.pi*p.BODIES[body][4]/180,places=3)
            self.assertAlmostEqual(g['bearing'],90,places=4)
            self.assertNotIn('height',g)
            self.assertIn('ΔH —',hud.lines(dict(kurs=60),g,'Point',None,0)[2])
    def test_no_calibration(self):
        with patch.dict(trails.prefs,{},clear=True):
            self.assertIsNone(mt.project(mark('Nyx I',2,3),dict(body='Nyx I')))
    def test_bad_location(self):
        for body,lon,lat in [('Crusader',1,1),('Pyro5',0,0),('x',1,1),('Terminus',181,0),('Nyx I',0,-91),('Daymar',math.nan,0),('Daymar',True,0)]:
            with self.assertRaises(ValueError):mt.coords(mark(body,lon,lat))
    def test_inventory(self):
        r=Path(__file__).parent
        m=json.loads((r/'markers.js').read_text('utf8').split('=',1)[1].rstrip(';\n'))
        sites=json.loads((r/'worlds.js').read_text('utf8').split('const sites=')[1].rstrip(';\n'))
        self.assertEqual(set(sites),set(m))
        self.assertEqual(sum(map(len,m.values())),3070)
        self.assertEqual(sum(x[0]=='river' for a in m.values() for x in a),46)
        for key in sites:
            self.assertEqual(len(sites[key]),len(m[key]))
            for a,x in zip(sites[key],m[key]):
                self.assertIn(x[0],mt.symbols)
                self.assertIn(x[1],mt.access)
                if a[3]=='Onyx Facility':self.assertEqual(x[:2],['onyx','manual'])
                if a[3]=='Drug Lab':self.assertEqual(x[:2],['lab','mixed'])
                if a[0]=='Crashed Javelin':self.assertEqual(x[:2],['wreck','manual'])
