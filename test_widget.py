import unittest, tempfile, json
from unittest.mock import patch
from pathlib import Path
import instruments as ins
import hud

class Overlay(unittest.TestCase):
    def test_roundtrip(self):
        with tempfile.TemporaryDirectory() as td, patch.object(hud,'prefs',Path(td)/'display.json'), patch.dict(hud.cfg), patch.dict(hud.status), patch.object(hud,'launch'), patch.object(hud,'reader'):
            hud.configure(dict(screen=-1,style=2,transparency=67,scale=150,bottom=True))
            hud.cfg.update(style=0,transparency=0,scale=80,bottom=False)
            hud.start(None)
            self.assertEqual((hud.cfg['style'],hud.cfg['transparency'],hud.cfg['scale'],hud.cfg['bottom']),(2,67,150,True))
            hud.prefs.write_text('{"screen":1,"scale":100,"bottom":false}')
            hud.start(None)
            self.assertEqual(hud.cfg['scale'],100)
    def test_limits(self):
        with patch.dict(hud.cfg):
            hud.configure(dict(style=100,transparency=100),False)
            self.assertEqual((hud.cfg['style'],hud.cfg['transparency']),(2,80))
            hud.configure(dict(style=-8,transparency=-50),False)
            self.assertEqual((hud.cfg['style'],hud.cfg['transparency']),(0,0))
    def test_no_fake_direction(self):
        for style in range(3):
            f=hud.lines(dict(kurs=33),dict(age=224),'Rock Cave 15',None,0)
            a=ins.art(style,f)
            labels=[op[4] for op in a['ops'] if op[0]=='t']
            self.assertIn('/showlocation',' '.join(labels))
            self.assertNotIn('134°',labels)
    def test_course(self):
        for lang in range(5):
            for style in range(3):
                f=hud.lines(dict(kurs=345),dict(turn=18,bearing=3,age=10,distance=834),'Point',None,lang)
                labels=[op[4] for op in ins.art(style,f,lang)['ops'] if op[0]=='t']
                self.assertIn('345°',labels)
                self.assertIn('003°',' '.join(labels))
                self.assertIn('~834 m',labels)
                self.assertIn('18°  ❯',labels)
    def test_samples(self):
        for style,sample in enumerate(ins.samples()):
            self.assertEqual((sample['w'],sample['h']),ins.DIMS[style])
            self.assertLessEqual(sample['w']*1.5,1100)
            self.assertLessEqual(sample['h']*1.5,280)
            self.assertIn('Rock Cave 15',json.dumps(sample))
