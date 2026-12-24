"""Planetenfeste Zielpeilung aus zwei eigenen, zeitgestempelten Systempositionen."""
import math as m
import re
import json,unicodedata
from pathlib import Path
from datetime import datetime
BODIES=json.loads(Path(__file__).with_name('Koerper.json').read_text('utf8'))

def relative(row, profile):
    _,x,y,z,r,h=profile
    v=(float(row['x'])-x,float(row['y'])-y,float(row['z'])-z)
    return v,m.hypot(*v)-r

def classify(row):
    # A match is accepted only in the vicinity of exactly one known body.
    matches=[]
    for name,p in BODIES.items():
        v,alt=relative(row,p)
        if -30000<alt<min(350000,0.65*p[4]):
            matches.append((name,alt))
    if len(matches)==1:
        name,alt=matches[0]
        row.update(body=name,system=BODIES[name][0],radial=alt)
    return row

# Location entries can contain both a moon and its parent, in either order.
PARENT={moon:planet for planet,moons in {
    'Hurston':'Aberdeen Arial Ita Magda','Crusader':'Cellin Daymar Yela',
    'ArcCorp':'Lyria Wala','microTech':'Calliope Clio Euterpe',
    'Pyro5':'Adir Fairo Fuego Ignis Pyro4 Vatra Vuur'
}.items() for moon in moons.split()}
def clean(s):
    return ''.join(k for k in unicodedata.normalize("NFKC",s.casefold()) if k.isalnum())
aliases={clean(k): k for k in BODIES}
codes="Hurston Arial Aberdeen Magda Ita Crusader Cellin Daymar Yela ArcCorp Lyria Wala microTech Calliope Clio Euterpe".split()
for key,n in zip("1 1a 1b 1c 1d 2 2a 2b 2c 3 3a 3b 4 4a 4b 4c".split(),codes):
    aliases['stanton'+key]=n
for key,n in zip("1 2 3 4 5 5a 5b 5c 5d 5e 5f 6".split(),"Pyro1 Monox Bloom Pyro4 Pyro5 Ignis Vatra Adir Fairo Fuego Vuur Terminus".split()):
    aliases['pyro'+key]=n
for i,k in enumerate("i ii iii iv v vi".split(),1):aliases['pyro'+k]=aliases['pyro'+str(i)]
for key,name in [('никс1','Nyx I'),('никсi','Nyx I'),('терминус','Terminus'),('деймар','Daymar'),('дэймар','Daymar'),('херстон','Hurston'),('хёрстон','Hurston'),('микротек','microTech'),('левски','Levski')]:
    if name in BODIES:aliases[key]=name
aliases.update(nyx1='Nyx I',nyxi='Nyx I',nyxii='Nyx II',nyxiii='Nyx III',nyx2='Nyx II',nyx3='Nyx III')
SYSTEMS={k.casefold():k for k in ('Nyx','Pyro','Stanton')}
MISMATCH='Ortsname und Koordinaten widersprechen sich.'
def context(d):
    # Match whole location records only. A gateway or a POI may name a world.
    sy=set()
    bodies=set()
    for field in ('ort','ids'):
        for row in (d.get(field) or '').split('/'):
            key=clean(row)
            if key in SYSTEMS:sy.add(SYSTEMS[key])
            if key in aliases:bodies.add(aliases[key])
    return sy,bodies
def detected(d):
    if not d or d.get('qt'):return None
    sy,b=context(d)
    leaves=b-{PARENT.get(n) for n in b}
    if len(leaves)!=1:return None
    name=next(iter(leaves))
    if name not in BODIES or sy-{BODIES[name][0]}:return None
    return name

def mismatch(row,live):
    body=row.get('body')
    if not body:return ''
    sy,b=context(live)
    if sy-{row['system']}:return ', '.join(sorted(sy))
    return ', '.join(sorted(b-{body,PARENT.get(body)}))

def conflict(row,live):
    return bool(mismatch(row,live))

def stamp(row):
    return datetime.fromisoformat(row['zeit']).timestamp()

def ground_issue(row):
    if not row or row.get('quelle')!='Auto':return 'Nur frische, automatisch erfasste Messungen haben eine verwendbare Uhrzeit.'
    if not row.get('body'):return 'Kein bekannter Himmelskörper in Reichweite.'
    if conflict(row,row):return MISMATCH
    if row.get('qt') or row['body'] in ('Crusader','Pyro5') or abs(row['radial'])>20000 or (row.get('radar') or 0)>10000 or any(w.strip().casefold().endswith('station') and 'research' not in w.casefold() for w in row.get('ort','').split('/')):
        return 'Zu hoch oder an einer Station. Bodenziel erst nahe der Oberfläche speichern.'
    return ''

def solve(fix,target,min_range=50):
    if not fix.get('body') or fix['body']!=target.get('body'):raise ValueError('Himmelskörper verschieden')
    profile=BODIES[fix['body']]
    R=profile[4];period=3600*profile[5]
    now,alt=relative(fix,profile)
    dest,talt=relative(target,profile)
    dt=stamp(fix)-stamp(target)
    # Only the time difference matters. Both vectors refer to the current fix time.
    phase=m.tau*m.remainder(dt,period)/period if period else 0.
    c,s=m.cos(phase),m.sin(phase)
    a,b,z=dest
    to=(c*a-s*b,s*a+c*b,z)
    x,y,z=now
    u=tuple(v/m.hypot(*now) for v in now)
    horiz=m.hypot(x,y)
    # atan2 remains accurate for nearby points. Difference vectors avoid acos cancellation.
    cross=(u[1]*to[2]-u[2]*to[1],u[2]*to[0]-u[0]*to[2],u[0]*to[1]-u[1]*to[0])
    theta=m.atan2(m.hypot(*cross),sum(a*b for a,b in zip(u,to)))
    distance=R*theta
    ans=dict(distance=distance,height=talt-alt,slant=m.dist(now,to),dt=dt,bearing=None)
    if horiz<10:ans['reason']='Am Pol ist die Nordrichtung nicht eindeutig.'
    elif distance<min_range:ans['reason']='Im Zielbereich. Sichtkontakt prüfen.'
    elif R*(m.pi-theta)<50:ans['reason']='Gegenpunkt. Keine eindeutige Peilung.'
    else:
        east=(-y*to[0]+x*to[1])/horiz
        north=(horiz*to[2]-z*(x*to[0]+y*to[1])/horiz)/m.hypot(*now)
        ans['bearing']=m.degrees(m.atan2(east,north))%360
    return ans

def turn(goal,heading):
    return (goal-heading+180)%360-180

class Track:
    """Integrate in a reference frame frozen at the original fix epoch."""
    def __init__(self,fix):
        self.fix=fix.copy()
        self.path=0.
        self.reason=''
        self.base=fix.get('hoehe')
        self.prev=fix.get('kurs')
        self.miss=None
        if not fix.get('body') or fix.get('quelle')!='Auto' or conflict(fix,fix):
            self.reason='Keine nutzbare Bodenposition.'
        elif self.base is None or self.prev is None:
            self.reason='Messung ohne Flugdaten.'
        else:
            self.profile=BODIES[fix['body']]
            self.xyz,self.alt=relative(fix,self.profile)
    def step(self,d,dt):
        if self.reason:return
        if not 0<=dt<=1 or any(d.get(k) is None for k in ('tempo','vertikal','kurs','hoehe')):
            self.reason='Flugdaten unterbrochen.'
        elif d.get('qt') or conflict(self.fix,d) or d.get('schiff')!=self.fix.get('schiff'):
            self.reason='Flugkontext gewechselt.'
        elif d.get('decoupled') and d['tempo']>1:
            self.reason='Entkoppelter Flug.'
        elif d['tempo']<0 or abs(d['vertikal'])>d['tempo']+10 or abs(d['hoehe']-self.base)>200000:
            self.reason='Unplausible Flugwerte.'
        if self.reason:return
        speed=0 if d.get('landed') or d['tempo']<.25 else m.sqrt(max(0,d['tempo']**2-d['vertikal']**2))
        length=speed*dt
        x,y,z=self.xyz
        r=m.hypot(x,y,z); rho=m.hypot(x,y)
        if rho<10:
            self.reason='Nordpol oder Südpol.'
            return
        angle=m.radians(self.prev+.5*turn(d['kurs'],self.prev))
        self.prev=d['kurs']
        north=(-x*z/(rho*r),-y*z/(rho*r),rho/r)
        east=(-y/rho,x/rho,0)
        alpha=length/r
        self.path+=length
        new_r=self.profile[4]+self.alt+d['hoehe']-self.base
        self.xyz=tuple(new_r*(v/r*m.cos(alpha)+(n*m.cos(angle)+e*m.sin(angle))*m.sin(alpha)) for v,n,e in zip(self.xyz,north,east))
        for k,a,b in zip('xyz',self.xyz,self.profile[1:4]):self.fix[k]=a+b
    def guide(self,target,live,age):
        # Sensitivity to an assumed 5-degree constant drift and 0.2 s timing difference.
        error=None
        if hasattr(self,'profile'):
            error=2*self.path*m.sin(m.radians(2.5))+(.2*m.tau*m.hypot(*self.xyz[:2])/(self.profile[5]*3600) if self.profile[5] else 0)
        g=dict(age=age,path=self.path,drift=error,miss=self.miss)
        def hint(s):
            g['hint']=s
            return g
        if self.reason:return hint(self.reason+' Mit /showlocation neu messen.')
        if not live:return hint('Messung veraltet. /showlocation erneut eingeben.')
        if target is None:return hint('Position erfasst. Punkt speichern oder Ziel wählen.')
        if self.fix['body']!=target['body']:return hint('Ziel liegt auf '+target['body']+'. Dort neu messen.')
        a=solve(self.fix,target)
        if a['dt']<0:return hint('Ziel ist neuer als die Messung. Neu messen.')
        g.update(a)
        if a['distance']>1:
            g['angle']=m.degrees(m.atan2(a['height'],a['distance']))
        if a['bearing'] is None:return hint('Zielnähe geschätzt. Mit /showlocation prüfen.' if a['distance']<50 and self.path else a['reason'])
        if error>=a['distance']:return hint('Ziel im möglichen Fehlerbereich. Neu messen und Sichtkontakt prüfen.')
        g['turn']=turn(a['bearing'],live['kurs'])
        if error>a['distance']*.25 or age>=600:return hint('Schätzung mit /showlocation korrigieren.')
        return hint('Vorwärts fliegen. Bei Seitwärtsflug oder Drift neu messen.')
