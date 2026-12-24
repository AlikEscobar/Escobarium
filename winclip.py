"""Small, read-only Windows clipboard adapter. Never log clipboard contents."""
import ctypes as ct
import time

def text_block(raw,wide):
    if wide:
        # GlobalSize is the allocation size. The payload ends at the *aligned*
        # NUL, and bytes beyond it may be invalid UTF-16.
        n=next((i for i in range(0,len(raw)-1,2) if raw[i:i+2]==b'\0\0'),len(raw))
        return raw[:n].decode('utf-16-le','replace')
    return raw.split(b'\0',1)[0].decode('ascii','replace')

class Clipboard:
    def __init__(self):
        self.u=ct.WinDLL('user32',use_last_error=True)
        self.k=ct.WinDLL('kernel32',use_last_error=True)
        ptr=ct.c_void_p
        for lib,key,typ,args in (
          (self.u,'GetClipboardSequenceNumber',ct.c_uint32,[]),
          (self.u,'OpenClipboard',ct.c_int,[ptr]),
          (self.u,'CloseClipboard',ct.c_int,[]),
          (self.u,'GetClipboardData',ptr,[ct.c_uint]),
          (self.u,'IsClipboardFormatAvailable',ct.c_int,[ct.c_uint]),
          (self.k,'GlobalSize',ct.c_size_t,[ptr]),
          (self.k,'GlobalLock',ptr,[ptr]),
          (self.k,'GlobalUnlock',ct.c_int,[ptr])):
            fn=getattr(lib,key)
            fn.argtypes=args
            fn.restype=typ

    def sequence(self):
        return self.u.GetClipboardSequenceNumber()

    def read(self):
        if not self.u.OpenClipboard(None):return None
        try:
            for fmt in (13,1):
                if not self.u.IsClipboardFormatAvailable(fmt):continue
                h=self.u.GetClipboardData(fmt)
                if not h:continue
                count=min(self.k.GlobalSize(h),2050 if fmt==13 else 1025)
                if not count:continue
                p=self.k.GlobalLock(h)
                if not p:continue
                try:raw=ct.string_at(p,count)
                finally:self.k.GlobalUnlock(h)
                return text_block(raw,fmt==13)
            return None
        finally:self.u.CloseClipboard()

class Reader:
    """Observe sequence changes plus a bounded independent XYZ check.
    Only a parsed XYZ tuple is retained between reads, never arbitrary contents.
    """
    def __init__(self,device,identify=None):
        self.device=device
        self.identify=identify
        self.reset(None)
        self.samples=0
        self.changes=0
        self.last_xyz=None
        self.baseline=False
        self.next_check=0
        self.last_poll=0
        self.source=''

    def reset(self,seq):
        self.seen=seq
        self.pending=None
        self.tries=0

    def poll(self,accept):
        now=time.monotonic()
        self.last_poll=now
        n=self.device.sequence()
        same=n==self.seen
        if same and (not self.identify or now<self.next_check):return
        if not same and n!=self.pending:
            self.pending=n
            self.tries=0
            self.start=now
            self.changes+=1
        self.next_check=now+.37
        text=self.device.read()
        self.samples+=1
        if n!=self.device.sequence():return 'retry'
        xyz=self.identify(text) if self.identify and text else None
        if same:
            if text is None:return
            if not self.baseline:
                self.last_xyz=xyz
                self.baseline=True
                return 'existing' if xyz else None
            if not xyz or xyz==self.last_xyz:return
            if accept(text,now):
                self.last_xyz=xyz
                self.source='scan'
                return 'received'
            return 'format'
        if text and accept(text,self.start):
            self.reset(n)
            self.last_xyz=xyz
            self.baseline=True
            self.source='event'
            return 'received'
        self.tries+=1
        if self.tries<(4 if text else 16):return 'retry'
        self.reset(n)
        if not text:return 'unavailable'
        self.baseline=True
        return 'format' if 'coordinates' in text.lower() or 'x:' in text.lower() else 'other'
