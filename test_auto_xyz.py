import unittest,threading
from unittest.mock import patch,Mock
from pathlib import Path
import tempfile,importlib.util
import trails,winclip

class AutoXYZ(unittest.TestCase):
    def setUp(self):
        # Do not touch the user's flight database, Windows vault or clipboard.
        spec=importlib.util.spec_from_file_location('auto_dashboard',Path(__file__).with_name('dashboard.py'))
        d=self.d=importlib.util.module_from_spec(spec)
        with patch.object(trails,'History',return_value=trails.History(':memory:')):
            spec.loader.exec_module(d)
        self.addCleanup(d.history.db.close)
        self.device=Mock()
        self.device.sequence.return_value=12
        self.device.read.return_value='Coordinates: x:1 y:1 z:1'
        mock=patch.object(winclip,'Clipboard',return_value=self.device)
        self.open=mock.start()
        self.addCleanup(mock.stop)
    def test_connections_do_not_reset_capture(self):
        d=self.d
        d.start_capture()
        first=d.reader
        with patch.object(d,'vault'),patch.object(d,'grpc'):
            d.handle({'pw':''})
            d.handle({'forget':True})
            d.handle({'watch':False})
            d.handle({'clear':True})
        self.assertIs(d.reader,first)
        self.assertTrue(d.state['watch'])
        self.open.assert_called_once()
    def test_no_old_fix_and_long_background_gap(self):
        d=self.d
        d.start_capture()
        accept=Mock(return_value=True)
        with patch.object(winclip.time,'monotonic',return_value=100):
            self.assertEqual(d.reader.poll(accept),'existing')
        accept.assert_not_called()
        with patch.object(winclip.time,'monotonic',return_value=1000):
            self.device.sequence.return_value=13
            with patch.object(d.stop_reader,'wait',side_effect=[False,True]),patch.object(d,'capture',accept):
                d.monitor()
        self.assertTrue(d.state['watch'])
        self.assertEqual(d.state['clip'],'received')
        accept.assert_called_once()
    def test_transient_failure_and_shutdown(self):
        d=self.d
        self.open.side_effect=[OSError('busy'),self.device]
        d.start_capture()
        self.assertEqual(d.state['clip'],'error')
        with patch.object(d.stop_reader,'wait',side_effect=[False,True]):
            d.monitor()
        self.assertTrue(d.state['watch'])
        d.stop_capture()
        d.start_capture()
        self.assertIsNone(d.reader)
        self.assertFalse(d.state['watch'])
        self.assertTrue(d.stop_reader.is_set())
    def test_controls_removed(self):
        for name in ('app.js','coach.js','index.html','approach.js'):
            content=Path(__file__).with_name(name).read_text('utf8')
            for leftover in ('id="watch"','planWatch',"$('watch')","call({watch:"):
                self.assertNotIn(leftover,content)
