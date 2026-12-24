"""Strudel: independent Win32 click-through navigation strip."""
import ctypes as C, ctypes.wintypes as W, math, time, threading, os
from pathlib import Path
import json,instruments,windoworder
prefs=Path(__file__).with_name('HUD-Einstellungen.json')
engine=None
reader=None
last_seen=0
cfg=dict(style=0,transparency=18,on=False,screen=-1,bottom=False,scale=100,lang=0,demo=False)
status=dict(count=1,error='',hot=False,ready=False,drawn=False,monitors=[],writeError=False,order=[],sides=[])
def snapshot():
    return dict(cfg,**status,alive=bool(engine and engine.is_alive() and time.monotonic()-last_seen<3))
def launch():
    global engine,last_seen
    if not reader or (engine and engine.is_alive()):return
    status.update(ready=False,drawn=False,error='',hot=False)
    last_seen=time.monotonic()
    engine=threading.Thread(target=run,args=(reader,),daemon=True)
    engine.start()

def start(read):
    global reader
    reader=read
    try:
        opts=json.loads(prefs.read_text('utf8'))
        configure({k:opts[k] for k in ('screen','bottom','scale','style','transparency') if k in opts},False)
    except FileNotFoundError:pass
    except Exception:status['writeError']=True
    launch()

def configure(a,write=True):
    if (a.get('on') or a.get('restart')) and reader:launch()
    for k in ('on','bottom','demo'):
        if type(a.get(k)) is bool: cfg[k]=a[k]
    for k,m in [('screen',31),('lang',4),('style',2),('transparency',80)]:
        if type(a.get(k)) is int:cfg[k]=max(-1 if k=='screen' else 0,min(m,a[k]))
    if a.get('scale') in (80,100,125,150):cfg['scale']=int(a['scale'])
    if status['ready'] and cfg['screen']>=status['count']:cfg['screen']=0
    if write and any(k in a for k in ('screen','bottom','scale','style','transparency')):
        try:
            tmp=prefs.with_suffix('.tmp')
            tmp.write_text(json.dumps({k:cfg[k] for k in ('screen','bottom','scale','style','transparency')}),'utf8')
            tmp.replace(prefs)
            status['writeError']=False
        except OSError:status['writeError']=True
    if not reader and os.name!='nt':
        cfg.update(on=False,demo=False)
    return snapshot()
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
    if turn is None and target and not demo and not d.get('qt'):
        if h is None:
            why=t('Flugdaten fehlen|Нет данных полёта|No flight data|Données absentes|Faltan datos')
        elif g.get('distance',1e30)<50:
            why=t('Zielbereich|Зона цели|Near target|Zone cible|Zona de destino')
        elif g.get('wrongWorld'):
            why=t('Anderer Himmelskörper|Другое небесное тело|Different world|Autre astre|Otro astro')
        elif g.get('calibrate'):
            why=t('Karte kalibrieren|Калибруй карту|Calibrate map|Calibrer la carte|Calibrar mapa')
        elif g.get('manual'):
            why=t('Automatisch messen|Повтори замер|New auto fix|Relevé auto|Medición automática')+' · /showlocation'
        elif g.get('age',0)>=900:
            why=t('Messung veraltet|Замер устарел|Expired fix|Relevé expiré|Medición antigua')+' · /showlocation'
        elif g.get('age') is not None:
            why=t('Peilung pausiert|Курс на паузе|Guidance paused|Guidage en pause|Guía pausada')+' · /showlocation'
        else:why='/showlocation'
        text=target[:18]+'   /   '+why
    note=''
    if not demo and h is not None and d.get('world'):
        note=d['world']+('    ·    '+str(round(d['radar']))+' m AGL' if d.get('radar')!=None else '')
    if turn is not None and not demo and g.get('age',0)>=600:
        note='/showlocation   ·   XYZ '+instruments.fix_time(g['age'])
    return instruments.Flight((h,turn,text,note),dict(name=target,distance=g.get('distance'),age=g.get('age'),height=g.get('height')))
def ticks(h):
    if h is None:return
    for v in range(math.floor(h/5)*5-45,math.floor(h/5)*5+51,5):
        if abs(v-h)<=45:yield v%360,v-h
def run(read):
    try:win(read)
    except Exception as e:
        status['error']=str(e)[:110] or type(e).__name__
        cfg.update(on=False,demo=False)
        status.update(ready=False,drawn=False,hot=False)
        print('HUD:',status['error'],flush=True)
def panel_box(monitor,where,scale,count,bottom):
    # The compass never shifts when tasks change. Fit only the side panel.
    x,y,width,height=monitor
    left,top,w,h=where
    edge=left+w+round(12*scale)
    room=x+width-edge-10
    depth=34+38*min(count,5)
    ratio=min(scale,room/278,(height-60)/depth)
    if ratio<.78:
        ratio=min(scale,(width-24)/326,(height-h-68)/depth)
        length=min(394,int((width-24)/ratio))
        edge=x+width-12-round(length*ratio)
        top=top-8-round(depth*ratio) if bottom else top+h+8
    else:
        length=min(394,int(room/ratio))
        if bottom:top=top+h-round(depth*ratio)
    return ratio,length,(edge,top,round(length*ratio),round(depth*ratio))

def win(read):
    global last_seen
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
    if not monitors:raise RuntimeError('No monitor')
    status['sides']=windoworder.sides(monitors)
    status['monitors']=[f'{w} × {h}' for x,y,w,h in monitors]
    if cfg['screen']>=len(monitors):cfg['screen']=0
    create=fn(u,'CreateWindowExW',P,W.DWORD,S,S,W.DWORD,I,I,I,I,P,P,P,P)
    # Each monitor has its own click-through surface. Never mix
    # SetLayeredWindowAttributes with UpdateLayeredWindow on the same window.
    windows=[check(create(0x080800A8,'STATIC','Escobarium HUD',0x80000000,
                     0,0,1,1,None,None,None,None)) for _ in monitors]
    panels=[check(create(0x080800A8,'STATIC','Escobarium Tasks',0x80000000,
                     0,0,1,1,None,None,None,None)) for _ in monitors]
    wnd=windows[0]
    class Size(C.Structure):
        _fields_=[('cx',W.LONG),('cy',W.LONG)]
    present=fn(u,'UpdateLayeredWindow',I,P,P,C.POINTER(W.POINT),
               C.POINTER(Size),P,C.POINTER(W.POINT),W.DWORD,P,W.DWORD)
    visible=fn(u,'IsWindowVisible',I,P)
    flush=fn(g,'GdiFlush',I)
    pos=fn(u,'SetWindowPos',I,P,P,I,I,I,I,I)
    show=fn(u,'ShowWindow',I,P,I)
    get=fn(u,'GetDC',P,P);release=fn(u,'ReleaseDC',I,P,P)
    screen=check(get(None));dc=check(fn(g,'CreateCompatibleDC',P,P)(screen))
    bitmap=check(fn(g,'CreateCompatibleBitmap',P,P,I,I)(screen,1100,384));release(None,screen)
    select=fn(g,'SelectObject',P,P,P);select(dc,bitmap)
    fn(g,'SetBkMode',I,P,I)(dc,1)
    color=fn(g,'SetTextColor',W.DWORD,P,W.DWORD)
    fill=fn(u,'FillRect',I,P,C.POINTER(R),P)
    draw=fn(u,'DrawTextW',I,P,S,I,C.POINTER(R),I)

    makefont=fn(g,'CreateFontW',P,*([I]*13+[S]))
    brush=fn(g,'CreateSolidBrush',P,W.DWORD)
    peek=fn(u,'PeekMessageW',I,C.POINTER(W.MSG),P,I,I,I)
    dispatch=fn(u,'DispatchMessageW',C.c_ssize_t,C.POINTER(W.MSG))
    msg=W.MSG()
    status['hot']=bool(fn(u,'RegisterHotKey',I,P,I,I,I)(wnd,1,0x4003,0x78))
    brushes={};fonts={};pens={}
    def px(x):return round(x*s)
    def rgb(hexcolor):
        return int.from_bytes(bytes.fromhex(hexcolor[1:]),'little')
    makepen=fn(g,'CreatePen',P,I,I,W.DWORD)
    move=fn(g,'MoveToEx',I,P,I,I,P)
    line=fn(g,'LineTo',I,P,I,I)
    def paint(display):
        for op in display['ops']:
            if op[0]=='r':
                _,x,y,w,height,c=op
                if c not in brushes:brushes[c]=check(brush(rgb(c)))
                fill(dc,C.byref(R(px(x),px(y),px(x)+max(1,px(w)),px(y)+max(1,px(height)))),brushes[c])
            elif op[0]=='p':
                _,x,y,xx,yy,c,width=op
                key=c,max(1,px(width))
                if key not in pens:pens[key]=check(makepen(0,key[1],rgb(c)))
                select(dc,pens[key]);move(dc,px(x),px(y),None);line(dc,px(xx),px(yy))
            else:
                _,x,y,w,v,n,c,align=op
                k=px(n)
                if k not in fonts:fonts[k]=check(makefont(-k,0,0,0,600,0,0,0,1,0,0,4,0,'Segoe UI'))
                select(dc,fonts[k]);color(dc,rgb(c))
                draw(dc,v,-1,C.byref(R(px(x),px(y-n),px(x+w),px(y+n))),0x8824|{'c':1,'l':0,'r':2}[align])
    watch=windoworder.Watch(windoworder.Desktop(u,fn,pos),windows)
    panel_watch=windoworder.Watch(watch.api,panels)
    old_panels={}
    def hide_unused(windows,shown,targets):
        for i in list(shown):
            if i not in targets:
                show(windows[i],0)
                del shown[i]
    def present_window(wnd,where,shown,index):
        flush()
        check(present(wnd,None,C.byref(W.POINT(*where[:2])),C.byref(Size(*where[2:])),
                      dc,C.byref(W.POINT(0,0)),0,C.byref(blend),2))
        if shown.get(index)!=where or not visible(wnd) or (refresh_now and not (watch.api.style(wnd,-20)&8)):
            check(pos(wnd,-1,*where,0x50))
            shown[index]=where
        if not visible(wnd):raise RuntimeError('Monitor %d: Windows visibility check failed'%(index+1))
    old={};refresh=0;status['ready']=True
    previous_demo=False
    cyan=0x54fbc6;gold=0xffda67;dark=0x211308;white=0xfff8ef
    while True:
        last_seen=time.monotonic()
        while peek(C.byref(msg),None,0,0,1):
            if msg.message==0x312:cfg.update(on=not cfg['on'],demo=False)
            else:dispatch(C.byref(msg))
        a=cfg.copy()
        if not a['on']:
            status['drawn']=False
            for index in old:show(windows[index],0)
            old.clear()
            hide_unused(panels,old_panels,())
            panel_watch.clear()
            watch.clear()
            status['order']=[]
            time.sleep(.09);continue
        if previous_demo!=a['demo']:
            watch.clear()
            previous_demo=a['demo']
        frame=read(a)
        if a['demo']:
            frame=instruments.Flight((*frame[:3],watch.caption(a['lang'])),getattr(frame,'info',{}))
        targets=range(len(monitors)) if a['demo'] or a['screen']==-1 else [min(a['screen'],len(monitors)-1)]
        tasks=getattr(frame,'info',{}).get('task') if not a['demo'] else None
        side_targets=targets if tasks and tasks.get('rows') else ()
        hide_unused(windows,old,targets)
        hide_unused(panels,old_panels,side_targets)
        s=min(a['scale']/100,min(monitors[i][2] for i in targets)/660)
        width,depth=instruments.DIMS[a['style']]
        Wd,H=px(width),px(depth)
        # ULW_ALPHA with constant opacity. GDI paints RGB, not per-pixel alpha.
        blend=(C.c_ubyte*4)(0,0,round((100-a['transparency'])*2.55),0)
        if not a['demo']:paint(instruments.art(a['style'],frame,a['lang']))
        refresh_now=time.monotonic()>=refresh
        for index in targets:
            wnd=windows[index]
            x,y,w,height=monitors[index]
            # Self test stays well inside the monitor and identifies it.
            if a['demo']:paint(instruments.art(a['style'],frame,a['lang'],index+1))
            top=(height-H)//3 if a['demo'] else (height-H-px(28) if a['bottom'] else px(24))
            where=(x+(w-Wd)//2,y+top,Wd,H)
            present_window(wnd,where,old,index)
        base=s
        for index in side_targets:
            s,length,where=panel_box(monitors[index],old[index],base,len(tasks['rows']),a['bottom'])
            paint(instruments.task_panel(tasks,a['lang'],length))
            present_window(panels[index],where,old_panels,index)
        panel_watch.sample(side_targets)
        watch.sample(targets)
        status['order']=watch.summary()
        if refresh_now:refresh=time.monotonic()+1.5
        status['drawn']=True
        time.sleep(.067)
