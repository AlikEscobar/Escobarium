import os,sys,math,unittest
from datetime import datetime,timezone

import peilung as p
def surface(lat,lon,t=0,h=0):
 a,b=math.radians(lat),math.radians(lon)+t*math.tau/8928
 r=1e6+h
 return p.classify(dict(zeit=datetime.fromtimestamp(1797800000+t,timezone.utc).isoformat(),x=6469339219.763+r*math.cos(a)*math.cos(b),y=-3794425469.167+r*math.cos(a)*math.sin(b),z=r*math.sin(a),quelle='Auto'))
class Test(unittest.TestCase):
 def test_station(self):
  _,x,y,z,radius,_=p.BODIES['Terminus']
  r=p.classify(dict(x=x+radius+90000,y=y,z=z,quelle='Auto'))
  self.assertEqual(r['body'],'Terminus')
  self.assertTrue(p.ground_issue(r))
 def test_rotation(self):
  for dt in [60,600,8928,27000,7*86400]:
   r=p.solve(surface(27,156,dt,600),surface(27,156))
   self.assertLess(r['distance'],.001)
   self.assertIsNone(r['bearing'])
   self.assertAlmostEqual(r['height'],-600,places=4)
 def test_azimuth(self):
  for a,b,h in [(1,0,0),(0,1,90),(-1,0,180),(0,-1,270)]:
   r=p.solve(surface(0,0,450),surface(a,b))
   self.assertAlmostEqual(p.turn(r['bearing'],h),0,places=5)
   self.assertAlmostEqual(r['distance'],math.pi*1e6/180,places=4)
  self.assertAlmostEqual(p.solve(surface(0,-179.5,120),surface(0,179.5))['bearing'],270,places=5)
 def test_turn(self):
  self.assertEqual(p.turn(2,358),4);self.assertEqual(p.turn(358,2),-4)
 def test_unreliable(self):
  for a,b in [(surface(0,0),surface(0,180)),(surface(90,0),surface(-35,80))]:
   self.assertIsNone(p.solve(a,b)['bearing'])
 def init(self,heading):
  return p.Track(dict(surface(0,0),kurs=heading,hoehe=0))
 def test_ten_km_east(self):
  tr=self.init(90)
  v=dict(kurs=90,hoehe=0,tempo=100,vertikal=0)
  for i in range(2000):tr.step(v,.05)
  nav=tr.guide(surface(0,1),v,100)
  self.assertAlmostEqual(nav['distance'],math.pi*1e6/180-10000,places=3)
  self.assertAlmostEqual(nav['turn'],0,places=4)
  self.assertIn('turn',tr.guide(surface(0,1),v,181))
 def test_climb(self):
  t=self.init(0)
  d=dict(kurs=0,hoehe=60,tempo=100,vertikal=60)
  t.step(d,1)
  self.assertAlmostEqual(t.path,80)
  self.assertAlmostEqual(t.guide(surface(1,0),d,1)['height'],-60,places=3)
 def test_abort(self):
  for key in ['decoupled','qt']:
   t=self.init(90)
   v=dict(kurs=90,hoehe=0,tempo=90,vertikal=0)
   v[key]=True
   t.step(v,.05)
   self.assertNotIn('turn',t.guide(surface(1,0),v,1))
 def test_turnaround(self):
  tr=self.init(358)
  tr.step(dict(kurs=2,hoehe=0,tempo=100,vertikal=0),1)
  self.assertAlmostEqual(tr.xyz[1],0,places=4)
  self.assertAlmostEqual(tr.xyz[2],100,places=4)
if __name__=='__main__':unittest.main()
