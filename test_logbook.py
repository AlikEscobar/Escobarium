import unittest,tempfile,json,sqlite3
from pathlib import Path
import quests,instruments,hud,trails

class Log(unittest.TestCase):
 def setUp(self):
  temp=tempfile.TemporaryDirectory()
  self.addCleanup(temp.cleanup)
  self.f=Path(temp.name)/'Logbuch.json'
  self.q=quests.Tasks(self.f)
 def change(self,op,**kw):
  return self.q.action(dict(quest=op,rev=self.q.data['rev'],**kw))
 def test_priorities(self):
  self.change('add',title='Titan',place='Levski')
  self.change('add',title='Ice',place='Nyx I')
  u=self.q.current({})['id']
  self.change('pin',id=u)
  self.change('add',title='Test')
  q=quests.Tasks(self.f)
  for n in ('Nyx / Левски','Левский','NYX_Levski','Levski'):
   self.assertEqual(q.current({'ort':n})['title'],'Titan')
  for d in ({'ort':'Nyx II'},{'ort':'Levski','qt':True},None,{'ids':'Nyx / Levski Outpost'}):
   self.assertEqual(q.current(d)['title'],'Ice')
   self.assertFalse(q.current(d)['here'])
  self.assertTrue(q.current({'world':'Nyx I'})['here'])
 def test_roundtrip(self):
  self.change('add',title='Покупки',place='Левски',note='Long note\n#2')
  u=self.q.current(None)['id']
  self.change('edit',id=u,title='Titan',note='private')
  self.change('toggle')
  self.assertFalse(quests.Tasks(self.f).data['show'])
  self.change('done',id=u)
  self.assertEqual(quests.Tasks(self.f).current(None)['count'],0)
  self.change('done',id=u)
  self.assertEqual(self.q.current({})['title'],'Titan')
  self.change('remove',id=u)
  self.assertEqual(quests.Tasks(self.f).data['items'],[])
 def test_invalid(self):
  for t in ['   ','s'*101,'\x00']:
   self.assertIn('error',self.change('add',title=t))
  self.change('add',title='Test')
  self.assertIn('error',self.q.action(dict(quest='add',rev=0,title='Wrong')))
  self.assertEqual(len(self.q.data['items']),1)
  self.f.write_text('broken')
  self.assertTrue(quests.Tasks(self.f).error)
  self.assertEqual(self.f.read_text(),'broken')
 def test_hud(self):
  self.change('add',title='Titan',place='Levski',note='private')
  for style in range(3):
   for lang in range(5):
    f=hud.lines({'kurs':33},dict(turn=18,bearing=51,age=610,distance=834),'Point',None,lang)
    f.info['task']=self.q.current({'ort':'Levski'})
    art=instruments.art(style,f,lang)
    self.assertEqual(art['h'],instruments.DIMS[style][1])
    panel=instruments.task_panel(f.info['task'],lang)
    self.assertNotIn('private',str(panel))
    for label in ('Titan','Levski'):self.assertIn(label,str(panel))
    self.assertNotIn('private',str(art))
    for label in ('051°','/showlocation'):self.assertIn(label,str(art))
 def test_history_upgrade(self):
  with sqlite3.connect(self.f) as db:
   db.execute('CREATE TABLE track(id INTEGER PRIMARY KEY AUTOINCREMENT,body TEXT NOT NULL,lon REAL,lat REAL,flag INTEGER,dist REAL,stamp INTEGER)')
   db.execute("INSERT INTO track(body,lon,lat,flag,dist,stamp) VALUES('Terminus',5,0,3,0,1798100000)")
  db.close()
  h=trails.History(self.f)
  for i,t in enumerate([0,60,100,180,260]):h.record(dict(lon=6+i,lat=0,name='Terminus'),i==0,10,t)
  h.db.close()
  h=trails.History(self.f)
  self.addCleanup(h.db.close)
  a=h.action(dict(trail='read',world='Terminus'))
  self.assertEqual(a['ages'],[None,0,60,100,180,260])
  self.assertEqual(a['points'][1][2],3)
  self.assertRaises(ValueError,h.store,'Terminus',[[1,2,0,3]],ages=[-1])
 def test_autostart(self):
  from unittest.mock import patch
  import dashboard as d
  self.change('add',title='Titan')
  self.change('autostart')
  with patch.object(d,'tasks',quests.Tasks(self.f)),patch.object(d,'auto_checked',False),patch.dict(hud.cfg,on=False),patch.object(hud,'configure') as start:
   d.start_task_hud()
   d.start_task_hud()
   start.assert_called_once_with(dict(on=True,demo=False),False)
 def test_15_minutes(self):
  import peilung as p
  from test_peilung import surface
  t=p.Track(dict(surface(0,0),kurs=90,hoehe=0))
  v=dict(kurs=90,hoehe=0,tempo=100,vertikal=0)
  for _ in range(18000):t.step(v,.05)
  self.assertFalse(t.reason)
  self.assertAlmostEqual(t.path,90000,places=3)
  self.assertIn('turn',t.guide(surface(0,15),v,900))
  t.step(dict(v,qt=True),.05)
  self.assertNotIn('turn',t.guide(surface(0,15),v,901))
 def test_five_items_sorted_and_replenished(self):
  for i in range(7):self.change('add',title=str(i),place='Levski' if i in (0,1) else '',note='SECRET')
  u=self.q.data['items'][4]['id']
  self.change('pin',id=u)
  q=self.q.current(dict(ort='Nyx / Левски'))
  self.assertEqual(q['count'],7)
  self.assertEqual([x['title'] for x in q['rows']],['1','0','2','6','5'])
  self.assertNotIn('SECRET',str(q))
  self.change('done',id=q['rows'][0]['id'])
  q=self.q.current(dict(ort='Levski'))
  self.assertEqual([x['title'] for x in q['rows']],['0','2','6','5','4'])
  for lang in range(5):
   a=instruments.task_panel(q,lang)
   self.assertEqual(a['h'],224)
   self.assertIn('5 / 6',str(a))
   self.assertNotIn('SECRET',str(a))
 def test_no_open_tasks(self):
  self.assertIsNone(instruments.task_panel(self.q.current({})))
 def test_side_alignment_and_bounds(self):
  for width,height in [(1024,768),(1280,720),(1366,768),(1920,1080),(2560,1440),(3840,2160)]:
   for x in (-width,0,width):
    for size in (.8,1,1.25,1.5):
     for w,h in instruments.DIMS:
      w,h=round(w*size),round(h*size)
      for bottom in (True,False):
       for n in (1,5):
        a,b=x+(width-w)//2,height-h-round(28*size) if bottom else round(24*size)
        factor,length,(left,top,pw,ph)=hud.panel_box((x,0,width,height),(a,b,w,h),size,n,bottom)
        self.assertTrue(x<=left and left+pw<=x+width and 0<=top and top+ph<=height)
        self.assertTrue(left>=a+w or top+ph<=b or top>=b+h)
        if width>=1920 or size<=1 and width>=1280:self.assertGreater(left,a+w)
        self.assertGreater(factor,0)
 def test_timing(self):
  for age,color in [(180,'#adbfcb'),(299,'#adbfcb'),(300,'#ffdc54'),(599,'#ffdc54'),(600,'#ff827b'),(900,'#ff827b')]:
   f=hud.lines(dict(kurs=30,world='Terminus'),dict(turn=18,bearing=48,distance=55000,age=age),'Mine',None,0)
   text=instruments.art(0,f)['ops'][-1]
   self.assertEqual(text[6],color)
   self.assertIn(instruments.fix_time(age),text[4])
   self.assertEqual('/showlocation' in text[4],age>=600)
