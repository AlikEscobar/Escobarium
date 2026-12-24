"""One display list for the Windows HUD, the widget and the visual picker."""
import math

STYLES=('Vector','Orbit','Compact')
DIMS=((640,124),(490,164),(590,68))
class Flight(tuple):
    def __new__(cls,values,extra):
        obj=super().__new__(cls,values)
        obj.info=extra
        return obj

def degree(v):
    return '—' if v is None else '%03d°'%(round(v)%360)

def fix_time(age):
    return '%d:%02d'%(age//60,age%60)

def task_panel(task,lang=0,width=394):
    if not task or not task.get('rows'):return None
    rows=task['rows'][:5]
    height=34+38*len(rows)
    bg='#08131e'
    ops=[('r',0,0,width,height,bg),('r',0,0,width,32,'#eaf1f6')]
    def text(x,y,w,v,n,color,align='l'):
        ops.append(('t',x,y,w,str(v),n,color,align))
    name=['Meine Aufgaben','Мои задачи','My tasks','Mes tâches','Mis tareas'][lang]
    text(12,16,width-92,name,16,'#101e2b')
    text(width-82,16,68,str(len(rows))+' / '+str(task['count']),13,'#264056','r')
    for i,q in enumerate(rows):
        y=33+i*38
        active=q['here']
        accent='#98f7dd' if active else '#c2d2e1'
        if active:
            ops.extend([('r',0,y,width,37,'#123336'),('r',0,y,3,37,accent)])
        if i:ops.append(('r',10,y-1,width-20,1,'#324656'))
        text(7,y+18,24,'★' if q['pinned'] else '%02d'%(i+1),13,'#e9ff9d' if q['pinned'] else accent,'c')
        text(39,y+(12 if q['place'] else 18),width-48,q['title'],15,'#ffffff')
        if q['place']:
            prefix=['Hier','Здесь','Here','Ici','Aquí'][lang]+'  ·  ' if active else ''
            text(39,y+28,width-48,prefix+q['place'],12,accent)
    return dict(w=width,h=height,ops=ops,bg=bg)

def art(style,frame,lang=0,monitor=0):
    h,turn,text,note=frame
    info=getattr(frame,'info',{})
    valid=h is not None and turn is not None
    target=info.get('name','')
    title=(target or text) if valid else text
    if monitor:title='M%d    /    '%monitor+title
    course=degree(h)
    aim=degree(h+turn) if valid else '—'
    def l(v):return v.split('|')[lang]
    diff=('❮  ' if turn<-.75 else '')+('%d°'%round(abs(turn)) if abs(turn)>=.75 else l('HALTEN|ПРЯМО|HOLD|CAP|RECTO'))+('  ❯' if turn>=.75 else '') if valid else '—'
    dist=info.get('distance') if valid else None
    distance='—' if dist is None else ('~%.1f km'%(dist/1000) if dist>=1000 else '~%d m'%round(dist))
    hd=l('KURS|КУРС|HDG|CAP|RUMBO')
    br=l('SOLL|ЦЕЛЬ|BRG|CIBLE|META')
    rng=l('DISTANZ|ДИСТАНЦИЯ|RANGE|DISTANCE|DISTANCIA')
    correction=l('DREHEN|ПОВОРОТ|TURN|VIRAGE|GIRO')
    age=info.get('age')
    sub=note
    if valid and not sub.startswith('/showlocation'):
        if info.get('height') is not None:sub+=('   ·   ' if sub else '')+'ΔH %+.0f m'%info['height']
        if age is not None:sub+=('   ·   ' if sub else '')+'XYZ '+fix_time(age)
    accent=('#52e7e0','#ffc05c','#c3fa60')[style]
    bg=('#061722','#181713','#0b161b')[style]
    panel=('#0e2b37','#27231c','#1d3129')[style]
    white='#f1f8fb';soft='#adbfcb';dim=('#335468','#66553e','#38504a')[style]
    warn='#ffbb63' if sub.startswith('/showlocation') else soft
    if valid and not monitor and age is not None:
        warn='#ff827b' if age>=600 else '#ffdc54' if age>=300 else soft
    W,H=DIMS[style]
    ops=[]
    def r(x,y,w,b,c):ops.append(('r',x,y,w,b,c))
    def path(x,y,x1,y1,c,width=1):ops.append(('p',round(x),round(y),round(x1),round(y1),c,width))
    def label(x,y,w,s,size,col=white,align='c'):ops.append(('t',x,y,w,str(s),size,col,align))
    def dial(b,x,y,rad):
        a=math.radians(b)
        return x+rad*math.sin(a),y-rad*math.cos(a)
    r(0,0,W,H,bg)
    if style==0:
        r(0,0,W,2,accent)
        if h is not None:
            for v in range(math.floor(h/5)*5-45,math.floor(h/5)*5+51,5):
                if abs(v-h)>45:continue
                x=round(320+(v-h)*6.55)
                if abs(x-320)<49:continue
                big=v%15==0
                r(x,29 if big else 36,2 if big else 1,13 if big else 6,accent if v%45==0 else soft)
                if big:label(x-20,16,40,'NESW'[(v//90)%4] if v%90==0 else str(v%360),14,accent if v%90==0 else white)
        r(273,2,94,39,'#f6fbff');label(273,21,94,course,27,'#0a1a29')
        r(0,45,W,1,dim)
        if valid:
            x=320+max(-45,min(45,turn))*6.55
            label(round(x)-12,45,24,'◆' if abs(turn)<=45 else '❮' if turn<0 else '❯',17,'#ffc460')
        label(18,73,276 if valid else 603,title,19,white,'l')
        if valid:
            label(306,73,105,br+'  '+aim,16,soft)
            label(415,73,92,diff,20,accent)
            label(510,73,112,distance,19,white,'r')
        r(18,93,W-36,1,dim)
        label(18,108,604,sub or 'ESCOBARIUM',13,warn,'l')
    elif style==1:
        x=y=82
        for a in range(0,360,5):
            long=a%30==0
            path(*dial(a,x,y,60 if long else 65),*dial(a,x,y,70),accent if a%90==0 else dim,2 if long else 1)
        if valid:
            pt=dial(turn,x,y,64)
            for da in (-10,10):path(*pt,*dial(turn+da,x,y,46),accent,4)
        label(37,60,90,hd,12,soft)
        label(27,83,110,course,29)
        label(42,109,80,diff,16,accent)
        r(164,19,1,126,dim)
        label(183,27,290,title,18,white,'l')
        r(183,48,287,1,dim)
        for xx,ww,name,v,cc in ((183,115,br,aim,accent),(301,170,rng,distance,white)):
            label(xx,68,ww,name,12,soft,'l');label(xx,93,ww,v,24,cc,'l')
        label(183,132,290,sub or 'ESCOBARIUM',13,warn,'l')
    else:
        r(0,0,4,H,accent);r(4,0,92,H,panel);label(6,15,88,hd,11,soft);label(6,41,88,course,25,accent)
        label(111,22,207 if valid else 460,title,16,white,'l')
        label(111,46,206 if valid else 460,sub or 'ESCOBARIUM',12,warn,'l')
        if valid:
            for xx,ww,name,val,cc in ((320,72,br,aim,soft),(394,87,correction,diff,accent),(482,104,rng,distance,white)):
                label(xx,16,ww,name,11,soft);label(xx,42,ww,val,17,cc)
    return dict(w=W,h=H,ops=ops,bg=bg)

def samples(lang=0):
    f=Flight((106,28,'','Terminus   ·   129 m AGL'),dict(name='Rock Cave 15',distance=18420,age=12))
    return [art(i,f,lang) for i in range(3)]
