import ctypes as c
from pathlib import Path
import tempfile,sqlite3,unittest
from unittest.mock import patch
import trails, hud, vault, catalog

class Upgrade(unittest.TestCase):
    def setUp(self):
        folder=tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root=Path(folder.name)
        self.file=self.root/'test.sqlite3'

    def history(self):
        h=trails.History(self.file)
        self.addCleanup(h.db.close)
        return h

    def test_existing_database(self):
        db=sqlite3.connect(self.file)
        db.executescript("""CREATE TABLE track(id INTEGER PRIMARY KEY AUTOINCREMENT,
          body TEXT NOT NULL,lon REAL,lat REAL,flag INTEGER,dist REAL);
          INSERT INTO track(body,lon,lat,flag,dist) VALUES('Terminus',0,1,3,0);""")
        db.close()
        h=self.history()
        with patch.object(trails.time,'time',return_value=1798100000):
            h.record(dict(name='Terminus',lon=45,lat=80),True,0)
        data=self.history().action(dict(world='Terminus',trail='read'))
        self.assertEqual(data['stamps'],[None,1798100000])
        self.assertEqual(data['points'][0],(0,1,3,0))

    def test_old_import(self):
        h=self.history()
        data=h.action(dict(world='Daymar',trail='import',points=[[2,6,3,0]]))
        self.assertEqual(data['stamps'],[None])

    def test_bad_date(self):
        h=self.history()
        for bad in [[],[True],[0],['date'],[9000000000]]:
            with self.assertRaises(ValueError):h.store('Daymar',[[0,0,3,0]],stamps=bad)
        self.assertEqual(h.summary('Daymar')[2],0)

    def test_credential_encoding(self):
        def fake(ref,flags):
            cred=c.cast(ref,c.POINTER(vault.Credential)).contents
            self.assertEqual(cred.TargetName,vault.TARGET)
            self.assertEqual((cred.Persist,cred.Type),(2,1))
            self.assertEqual(c.string_at(cred.CredentialBlob,cred.CredentialBlobSize).decode('utf-16-le'),'demo-local')
            return True
        with patch.object(vault,'function',return_value=fake):vault.save('demo-local')

    def test_no_secrets_in_settings(self):
        import json
        with patch.object(hud,'prefs',self.root/'prefs.json'),patch.dict(hud.cfg),patch.dict(hud.status):
            hud.configure(dict(screen=1,bottom=True,scale=125,lang=1,demo=True))
            self.assertEqual(json.loads(hud.prefs.read_text()),dict(screen=1,bottom=True,scale=125,style=0,transparency=18))

    def test_hud_mock(self):
        # Check argument arity and monitor selection without a real Windows session.
        pos=[];draw=[]
        class Lib:
            def __getattr__(self,key):
                def fn(*args):
                    if len(args)!=len(fn.argtypes):raise AssertionError(key)
                    if key=='EnumDisplayMonitors':
                        for x in (1920,0):
                            rect=hud.W.RECT(x,0,x+1920,1080)
                            args[2](None,None,c.pointer(rect),0)
                    if key=='PeekMessageW':return 0
                    if key=='SetWindowPos':pos.append(args[2:6])
                    if key=='UpdateLayeredWindow':
                        assert args[-1]==2 and list(args[-2]._obj)==[0,0,209,0]
                        draw.append((args[3]._obj.cx,args[3]._obj.cy))
                    return 1
                return fn
        with patch.object(c,'WinDLL',create=True,return_value=Lib()),patch.object(c,'WINFUNCTYPE',create=True,new=c.CFUNCTYPE),patch.dict(hud.cfg,screen=1,on=True,bottom=False,scale=100),patch.dict(hud.status),patch.object(hud.time,'sleep',side_effect=StopIteration):
            with self.assertRaises(StopIteration):hud.win(lambda _:hud.lines({}, {}, '',None,0,True))
            self.assertEqual(pos,[(2560,24,640,124)])
            self.assertEqual(draw,[(640,124)])
            self.assertTrue(hud.status['drawn'])
            hud.cfg['demo']=True
            with self.assertRaises(StopIteration):hud.win(lambda _:hud.lines({}, {}, '',None,0,True))
            self.assertEqual(pos[1:],[(640,318,640,124),(2560,318,640,124)])
            self.assertEqual(draw,[(640,124)]*3)

            hud.cfg.update(screen=-1,demo=False)
            with self.assertRaises(StopIteration):
                hud.win(lambda _:hud.lines(dict(kurs=30),dict(turn=15,bearing=45,distance=1250,age=20),'Test',None,0))
            self.assertEqual(pos[-2:],[(640,24,640,124),(2560,24,640,124)])

    def test_mirror_settings(self):
        import json
        with patch.object(hud,'prefs',self.root/'prefs.json'),patch.dict(hud.cfg),patch.dict(hud.status):
            hud.configure(dict(screen=-1))
            self.assertEqual(json.loads(hud.prefs.read_text())['screen'],-1)

    def test_navigation_states(self):
        d=dict(kurs=90)
        for kwargs,fragment in [({'age':900},'veraltet'),({'age':40,'manual':True},'Automatisch'),
                                ({'wrongWorld':True},'Anderer'),({'distance':10},'Zielbereich')]:
            _,turn,text,_=hud.lines(d,kwargs,'Test',None,0)
            self.assertIsNone(turn)
            self.assertIn('Test',text)
            self.assertIn(fragment,text)
        for lang in range(5):
            _,turn,text,note=hud.lines(d,dict(turn=-45,bearing=45,distance=1234,age=659),'Test',None,lang)
            self.assertEqual(turn,-45)
            self.assertIn('Test',text)
            self.assertIn('/showlocation',note)
            self.assertIn('10:59',note)
    def test_hud_fault(self):
        with patch.object(hud,'win',side_effect=OSError('simulated')),patch.dict(hud.cfg,on=True),patch.dict(hud.status,hot=True,ready=True,drawn=True),patch('builtins.print'):
            hud.run(None)
            self.assertFalse(any(hud.status[k] for k in ['ready','hot','drawn']))
            self.assertFalse(hud.cfg['on'])
            self.assertEqual(hud.status['error'],'simulated')

    def test_untrusted_slug(self):
        ad=dict(id=14,id_item=5843,type='item',currency='UEC',unit='scu',operation='buy',
                quality=947,price='7200000',date_expiration=200,is_sold_out=0,slug='../bad')
        self.assertFalse(catalog.listings([ad],5843,100)[0]['slug'])
