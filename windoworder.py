"""Non-activating placement of our own HUDs. Compare only with the foreground.
Never collect window titles, process details, pixels or keyboard events.
"""
import ctypes as C
from ctypes import wintypes as W
import time

# SWP_NOSIZE | SWP_NOMOVE | SWP_NOACTIVATE | SWP_NOOWNERZORDER
KEEP=0x0213
TOPMOST=-1
TOP=0
NOTOPMOST=-2

def overlaps(a,b):
    return min(a[2],b[2])>max(a[0],b[0]) and min(a[3],b[3])>max(a[1],b[1])

def sides(monitors):
    if len(monitors)!=2:return ['']*len(monitors)
    a,b=monitors
    if a[0]+a[2]<=b[0]:return ['left','right']
    if b[0]+b[2]<=a[0]:return ['right','left']
    return ['','']

class Desktop:
    def __init__(self,lib,bind,move):
        P=C.c_void_p
        I=C.c_int
        self.fore=bind(lib,'GetForegroundWindow',P)
        self.top=bind(lib,'GetTopWindow',P,P)
        self.next=bind(lib,'GetWindow',P,P,W.UINT)
        self.style=bind(lib,'GetWindowLongW',W.LONG,P,I)
        self.minimized=bind(lib,'IsIconic',I,P)
        self.getrect=bind(lib,'GetWindowRect',I,P,C.POINTER(W.RECT))
        self.move=move
    def bounds(self,hwnd):
        r=W.RECT()
        if not self.getrect(hwnd,C.byref(r)):return None
        return r.left,r.top,r.right,r.bottom
    def compare(self,own,foreground):
        # A changing desktop may invalidate a handle. Stop on repeats, a
        # change of focus, missing windows or the work limit. No guesses.
        h=self.top(None)
        seen=set()
        for _ in range(256):
            if not h or h in seen:break
            seen.add(h)
            if h in (own,foreground) and own in seen and foreground in seen:
                if self.fore()!=foreground:return 'unknown'
                return 'front' if h==foreground else 'behind'
            h=self.next(h,2) # GW_HWNDNEXT
        return 'unknown'
    def lift(self,own,reset=False):
        # HWND_TOP advances an already-topmost window within its own band.
        # If a second check still finds it behind, renew the band once.
        if reset:self.move(own,NOTOPMOST,0,0,0,0,KEEP)
        if reset or not (self.style(own,-20)&8):
            if not self.move(own,TOPMOST,0,0,0,0,KEEP):return False
        return bool(self.move(own,TOP,0,0,0,0,KEEP))

class Watch:
    def __init__(self,desktop,windows):
        self.api=desktop
        self.own=windows
        self.clear()
    def clear(self):
        self.records={}
        self.last={}
        self.due=0
        self.foreground=None
    def sample(self,active,now=None):
        now=time.monotonic() if now is None else now
        active=tuple(active)
        for i in list(self.records):
            if i not in active:
                self.records.pop(i,None);self.last.pop(i,None)
        try:
            fg=self.api.fore()
            changed=fg!=self.foreground
            if changed:self.foreground=fg
            if not changed and now<self.due:return
            self.due=now+.25
            if not fg or fg in self.own or self.api.minimized(fg):return
            box=self.api.bounds(fg)
            if not box:return
            for i in active:
                wnd=self.own[i]
                area=self.api.bounds(wnd)
                if not area or not overlaps(area,box):continue
                stage=self.api.compare(wnd,fg)
                rep=self.records.get(i,{}).get('repairs',0)
                attempt=self.last.get(i,-10)
                if stage=='behind' and now-attempt>=.75 and self.api.fore()==fg:
                    self.last[i]=now
                    ok=self.api.lift(wnd)
                    stage=self.api.compare(wnd,fg)
                    if stage=='behind' and self.api.fore()==fg:
                        ok=self.api.lift(wnd,True)
                        stage=self.api.compare(wnd,fg)
                    if stage=='front':rep+=1
                    elif not ok and stage=='behind':stage='blocked'
                self.records[i]=dict(order=stage,repairs=rep,at=now)
        except (OSError,ValueError,TypeError,AttributeError,C.ArgumentError):
            for i in active:self.records[i]=dict(order='unknown',repairs=0,at=now)
    def summary(self,now=None):
        now=time.monotonic() if now is None else now
        return [dict(order=x['order'],repairs=x['repairs'],recent=now-x['at']<1.5) if (x:=self.records.get(i)) else None for i in range(len(self.own))]
    def caption(self,lang):
        labels=[('vorn','hinten'),('выше','ниже'),('above','below'),('devant','derrière'),('delante','detrás')][lang]
        def word(x):
            if not x or x['order']=='unknown':return '—'
            return labels[0 if x['order']=='front' else 1]+(' *' if not x['recent'] else '')
        return '     '.join('M%d  %s'%(i+1,word(x)) for i,x in enumerate(self.summary()))
