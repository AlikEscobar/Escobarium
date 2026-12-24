import unittest
from unittest.mock import Mock,call
import windoworder as z

class OrderTest(unittest.TestCase):
    def setUp(self):
        d=self.d=object.__new__(z.Desktop)
        d.fore=Mock(return_value=10)
        d.minimized=Mock(return_value=False)
        d.bounds=Mock(side_effect={10:(0,0,1920,1080),20:(640,25,1280,149),30:(2560,25,3200,149)}.get)
        d.style=Mock(return_value=8)
        d.top=Mock(return_value=30)
        self.stack=[30,10,20]
        d.next=Mock(side_effect=lambda h,_:(self.stack+[0])[self.stack.index(h)+1])
        d.move=Mock(return_value=1)
        self.w=z.Watch(d,[20,30])
    def test_raise_only_own_window_without_focus(self):
        def move(h,after,*args):
            self.assertEqual(h,20)
            self.assertTrue(args[-1]&0x10)
            self.stack=[30,20,10]
            return True
        self.d.move.side_effect=move
        self.w.sample([0,1],1)
        self.d.move.assert_called_once_with(20,0,0,0,0,0,z.KEEP)
        self.assertEqual(self.w.summary(1),[dict(order='front',repairs=1,recent=True),None])
        self.assertEqual(self.w.summary(4)[0]['recent'],False)
        self.w.sample([0,1],2)
        self.d.move.assert_called_once()
    def test_restoring_topmost_and_verifying(self):
        def move(h,after,*args):
            if after==-1:
                self.stack=[30,20,10]
            return 1
        self.d.move.side_effect=move
        self.w.sample([0,1],1)
        self.assertEqual([x.args[1] for x in self.d.move.call_args_list],[0,-2,-1,0])
        self.assertEqual(self.w.summary(1)[0]['order'],'front')
    def test_unresolved_and_rate_limit(self):
        self.w.sample([0,1],1)
        self.w.sample([0,1],1.3)
        self.assertEqual(self.w.summary(1.3)[0]['order'],'behind')
        self.assertEqual(self.d.move.call_count,4)
        self.assertEqual(self.w.summary(1.3)[0]['repairs'],0)
        self.w.clear()
        self.assertEqual(self.w.summary(2),[None,None])
    def test_negative_coordinates(self):
        self.assertEqual(z.sides([(0,0,1920,1080),(-1920,0,1920,1080)]),['right','left'])
        self.assertEqual(z.sides([(0,0,1920,1080),(1920,0,1920,1080)]),['left','right'])
        self.assertFalse(z.overlaps((-20,0,0,20),(0,0,20,20)))
        self.assertTrue(z.overlaps((-20,0,1,20),(0,0,20,20)))
    def test_no_guess_during_change(self):
        self.d.next.side_effect=lambda h,flag:h
        self.w.sample([0,1],1)
        self.d.move.assert_not_called()
        self.assertEqual(self.w.summary(1)[0]['order'],'unknown')
    def test_missing_foreground(self):
        self.d.fore.return_value=None
        self.w.sample([0,1],1)
        self.d.move.assert_not_called()
        self.assertEqual(self.w.summary(1),[None,None])
    def test_blocked(self):
        self.d.move.return_value=0
        self.w.sample([0,1],1)
        self.assertEqual(self.w.summary(1)[0]['order'],'blocked')
