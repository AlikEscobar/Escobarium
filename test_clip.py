import ctypes as ct
import unittest
from unittest.mock import Mock
import winclip

VALID='Coordinates: x:11001.101 y:-28912.50 z:375.000'
class ClipboardTests(unittest.TestCase):
    def test_allocation(self):
        for fmt,encoding in ((13,'utf-16-le'),(1,'ascii')):
            with self.subTest(fmt=fmt):
                mem=ct.create_string_buffer((VALID+'\0').encode(encoding)+b'\x00\xd8'*4000)
                c=winclip.Clipboard.__new__(winclip.Clipboard)
                c.u=Mock();c.k=Mock()
                c.u.OpenClipboard.return_value=1
                c.u.IsClipboardFormatAvailable.side_effect=lambda n:n==fmt
                c.u.GetClipboardData.return_value=4321
                c.k.GlobalLock.return_value=ct.addressof(mem)
                c.k.GlobalSize.return_value=ct.sizeof(mem)
                self.assertEqual(c.read(),VALID)
                c.k.GlobalUnlock.assert_called_once_with(4321)
                c.u.CloseClipboard.assert_called_once()
    def test_retry(self):
        device=Mock()
        device.sequence.return_value=21
        device.read.side_effect=[None,'',VALID[:12],VALID]
        reader=winclip.Reader(device)
        reader.reset(20)
        accept=lambda s,t:s==VALID
        self.assertEqual([reader.poll(accept) for _ in range(5)],['retry']*3+['received',None])
        self.assertEqual(device.read.call_count,4)
    def test_initial_and_unrelated(self):
        device=Mock()
        device.sequence.return_value=21
        reader=winclip.Reader(device)
        reader.reset(21)
        accept=Mock(return_value=False)
        self.assertIsNone(reader.poll(accept))
        device.read.assert_not_called()
        device.sequence.return_value=22
        device.read.return_value='unrelated text'
        self.assertEqual([reader.poll(accept) for _ in range(5)],['retry']*3+['other',None])
        self.assertNotIn('unrelated text',str({k:v for k,v in vars(reader).items() if k!='device'}))
    def test_change_during_read(self):
        device=Mock()
        device.sequence.side_effect=[1,2,2,2]
        device.read.side_effect=['old',VALID]
        reader=winclip.Reader(device)
        accept=Mock(return_value=True)
        self.assertEqual(reader.poll(accept),'retry')
        self.assertEqual(reader.poll(accept),'received')
        self.assertEqual(accept.call_count,1)
        self.assertEqual(accept.call_args.args[0],VALID)

class FallbackTests(unittest.TestCase):
    def test_constant_sequence(self):
        device=Mock()
        device.sequence.return_value=12
        old='Coordinates: x:1 y:1 z:1'
        device.read.side_effect=['unrelated',VALID,VALID,old]
        reader=winclip.Reader(device,lambda v:v if v in [old,VALID] else None)
        reader.reset(12)
        accept=Mock(return_value=True)
        for expected in [None,'received',None,'received']:
            reader.next_check=0
            self.assertEqual(reader.poll(accept),expected)
        self.assertEqual(accept.call_count,2)
        self.assertEqual(reader.source,'scan')
        self.assertEqual(reader.changes,0)

    def test_never_promote_existing_coordinates(self):
        device=Mock()
        device.sequence.return_value=12
        device.read.return_value=VALID
        reader=winclip.Reader(device,lambda t:t)
        reader.reset(12)
        accept=Mock(return_value=True)
        self.assertEqual(reader.poll(accept),'existing')
        reader.next_check=0
        self.assertIsNone(reader.poll(accept))
        accept.assert_not_called()
        device.sequence.return_value=13
        self.assertEqual(reader.poll(accept),'received')
        self.assertEqual(reader.source,'event')
