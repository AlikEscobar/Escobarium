"""Strudel: independent Win32 click-through navigation strip."""
import ctypes as C, ctypes.wintypes as W, math, time, threading, os
cfg=dict(on=False,screen=0,bottom=False,scale=100,lang=0,demo=False)
status=dict(count=1,error='',hot=False)
def configure(a):
    for k in ('on','bottom','demo'):
        if type(a.get(k)) is bool: cfg[k]=a[k]
    for k,m in [('screen',31),('lang',4)]:
        if type(a.get(k)) is int:cfg[k]=max(0,min(m,a[k]))
    if a.get('scale') in (80,100,125,150):cfg['scale']=int(a['scale'])
    return {**cfg,**status}
def lines(d,g,target,death,lang,demo=False):
    def t(s):return s.split('|')[lang]
    if demo:
        h=(time.monotonic()*10)%360
        d=dict(kurs=h,radar=845)
        g=dict(turn=(154-h+540)%360-180,bearing=154,distance=18420,height=-832,age=12)
        target='DEMO';death=None
    h=d.get('kurs')
    if h is not None:h=h%360
    turn=g.get('turn') if h is not None and not d.get('qt') else None
    if turn is None:
        text='QUANTUM' if d.get('qt') else t('Warte auf Flugwerte|Нет данных полёта|Waiting for flight data|En attente de vol|Esperando datos') if h is None else t('Ziel wählen|Выбери цель|Select target|Choisir une cible|Elegir destino') if not target else '/showlocation'
    else:
        dist=g['distance']
        direction=t('HALTEN|ПРЯМО|HOLD|CAP|RECTO') if abs(turn)<.75 else ('◀ ' if turn<0 else '')+str(round(abs(turn)))+'°'+(' ▶' if turn>0 else '')
        text='%s   %03d°    %s    ~%s    %s    %ds'%(target[:18],round(g['bearing'])%360,direction,('%.1f km'%(dist/1000) if dist>=1000 else '%.0f m'%dist),('ΔH %+.0f m'%g['height'] if 'height' in g else 'ΔH —'),g['age'])
    note=''
    if not demo and h is not None and d.get('world'):
        note=d['world']+('    ·    '+str(round(d['radar']))+' m AGL' if d.get('radar')!=None else '')
    return h,turn,text,note
def ticks(h):
    if h is None:return
    for v in range(math.floor(h/5)*5-45,math.floor(h/5)*5+51,5):
        if abs(v-h)<=45:yield v%360,v-h
def run(read):
    try:win(read)
    except Exception as e:
        status['error']=str(e)[:110] or type(e).__name__
        cfg['on']=False
        print('HUD:',status['error'],flush=True)
def win(read):
    u=C.WinDLL('user32',use_last_error=True);g=C.WinDLL('gdi32',use_last_error=True)
    P=C.c_void_p;I=C.c_int;S=C.c_wchar_p;R=W.RECT
    def fn(d,n,r,*a):
        f=getattr(d,n);f.argtypes=a;f.restype=r;return f
    def check(v):
        if not v:raise C.WinError(C.get_last_error())
        return v
    if hasattr(u,'SetThreadDpiAwarenessContext'):fn(u,'SetThreadDpiAwarenessContext',P,P)(-4)
    monitors=[]
    cb=C.WINFUNCTYPE(I,P,P,C.POINTER(R),W.LPARAM)
    @cb
    def add(m,dc,r,l):
        a=r.contents;monitors.append((a.left,a.top,a.right-a.left,a.bottom-a.top));return 1
    check(fn(u,'EnumDisplayMonitors',I,P,P,cb,W.LPARAM)(None,None,add,0))
    monitors.sort(key=lambda a:a[:2]!=(0,0));status['count']=len(monitors)
    create=fn(u,'CreateWindowExW',P,W.DWORD,S,S,W.DWORD,I,I,I,I,P,P,P,P)
    wnd=check(create(0x080800A0,'STATIC','Strudel HUD',0x80000000,0,0,1,1,None,None,None,None))
    check(fn(u,'SetLayeredWindowAttributes',I,P,W.DWORD,C.c_ubyte,W.DWORD)(wnd,0,233,3))
    pos=fn(u,'SetWindowPos',I,P,P,I,I,I,I,I)
    show=fn(u,'ShowWindow',I,P,I)
    get=fn(u,'GetDC',P,P);release=fn(u,'ReleaseDC',I,P,P)
    screen=check(get(None));dc=check(fn(g,'CreateCompatibleDC',P,P)(screen))
    bitmap=check(fn(g,'CreateCompatibleBitmap',P,P,I,I)(screen,1100,220));release(None,screen)
    select=fn(g,'SelectObject',P,P,P);select(dc,bitmap)
    fn(g,'SetBkMode',I,P,I)(dc,1)
    color=fn(g,'SetTextColor',W.DWORD,P,W.DWORD)
    fill=fn(u,'FillRect',I,P,C.POINTER(R),P)
    draw=fn(u,'DrawTextW',I,P,S,I,C.POINTER(R),I)
    copy=fn(g,'BitBlt',I,P,I,I,I,I,P,I,I,W.DWORD)
    makefont=fn(g,'CreateFontW',P,*([I]*13+[S]))
    brush=fn(g,'CreateSolidBrush',P,W.DWORD)
    peek=fn(u,'PeekMessageW',I,C.POINTER(W.MSG),P,I,I,I)
    dispatch=fn(u,'DispatchMessageW',C.c_ssize_t,C.POINTER(W.MSG))
    msg=W.MSG()
    status['hot']=bool(fn(u,'RegisterHotKey',I,P,I,I,I)(wnd,1,0x4003,0x78))
    brushes={};fonts={}
    def px(x):return round(x*s)
    def rect(x,y,w,h,c):
        if c not in brushes:brushes[c]=check(brush(c))
        fill(dc,C.byref(R(px(x),px(y),px(x+w),px(y+h))),brushes[c])
    def label(x,y,w,v,n,c):
        k=px(n)
        if k not in fonts:fonts[k]=check(makefont(-k,0,0,0,600,0,0,0,1,0,0,4,0,'Segoe UI'))
        select(dc,fonts[k]);color(dc,c)
        draw(dc,v,-1,C.byref(R(px(x),px(y),px(x+w),px(y+n+7))),0x825)
    old=None
    cyan=0xffe288;gold=0x83ceff;dark=0x1d1209;white=0xfff8ef
    while True:
        while peek(C.byref(msg),None,0,0,1):
            if msg.message==0x312:cfg.update(on=not cfg['on'],demo=False)
            else:dispatch(C.byref(msg))
        a=cfg.copy()
        if not a['on']:
            if old:show(wnd,0);old=None
            time.sleep(.09);continue
        h,turn,text,note=read(a)
        x,y,w,height=monitors[min(a['screen'],len(monitors)-1)]
        s=min(a['scale']/100,w/660)
        Wd,H=px(640),px(123 if note else 95)
        where=(x+(w-Wd)//2,y+(height-H-px(28) if a['bottom'] else px(24)),Wd,H)
        if where!=old:
            check(pos(wnd,-1,*where,0x50));old=where
        rect(0,0,640,123,0);rect(0,0,640,94,dark);rect(0,0,640,2,cyan)
        for v,delta in ticks(h):
            xx=320+delta*6.6
            rect(xx,31 if v%15==0 else 40,1.4,16 if v%15==0 else 7,cyan if v%45==0 else 0x95816e)
            if v%15==0 and abs(delta)>6:label(xx-22,5,44,['N','E','S','W'][v//90] if v%90==0 else str(v),15,cyan if v%90==0 else white)
        rect(284,3,72,31,0x422718)
        label(284,3,72,'—' if h is None else '%03d°'%(round(h)%360),22,white)
        rect(319,35,2,18,white)
        if turn is not None:
            marker=320+max(-45,min(45,turn))*6.6
            label(marker-14,35,28,'◆' if abs(turn)<=45 else '◀' if turn<0 else '▶',17,gold)
        label(5,58,630,text,18,gold if turn is not None else cyan)
        if note:rect(65,96,510,27,dark);label(66,97,508,note,15,0x99aaff)
        out=check(get(wnd))
        try:check(copy(out,0,0,Wd,H,dc,0,0,0xcc0020))
        finally:release(wnd,out)
        time.sleep(.067)
