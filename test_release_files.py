import os, tempfile, hashlib, unittest, json
from pathlib import Path
from check_package import verify

class Release(unittest.TestCase):
    def test_change_and_deletion(self):
        with tempfile.TemporaryDirectory() as td:
            folder=Path(td).resolve()
            data=folder/'example.txt'
            data.write_bytes(b'original')
            (folder/'SHA256SUMS.txt').write_text(hashlib.sha256(b'original').hexdigest()+'  example.txt\n', 'utf8')
            self.assertEqual(verify(folder),(1,[]))
            data.write_bytes(b'changed')
            self.assertEqual(verify(folder),(1,['Changed: example.txt']))
            data.unlink()
            self.assertEqual(verify(folder),(1,['Missing or unreadable: example.txt']))

    def test_images(self):
        root=Path(__file__).parent
        tours=json.loads((root/'tours.js').read_text('utf8').split('=',1)[1].strip().rstrip(';'))
        self.assertEqual(sum(bool(t.get('example')) for t in tours),9)
        credits=(root/'Bildquellen.txt').read_text('utf-8-sig')
        self.assertEqual(sum(bool(t['pic']) for t in tours),12)
        for t in tours:
            if t['pic']:
                self.assertIn(t['pic'],credits)
                self.assertIn('CC BY-SA 4.0',t['credit'])
            self.assertIn(t['file'],credits)

    def test_distributed_sources(self):
        root=Path(__file__).parent
        for name in ['RSI-LICENSE.txt','Quellen-Quantum.txt','Bildquellen.txt','00-Start.txt','Liesmich.txt','HUD.txt','Testflug.txt']:
            self.assertGreater((root/name).stat().st_size,500)
        self.assertIn('Escobarium 1.5',(root/'index.html').read_text('utf8'))
        self.assertNotIn('1.5 β',(root/'index.html').read_text('utf8'))
