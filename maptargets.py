"""Map anchors stay in atlas coordinates. Project at the fix epoch for guidance."""
import math
import peilung as p
import trails

symbols=('pin','star','ore','cave','onyx','lab','stash','river','wreck','ruin','site','alert')
access=('unknown','manual','qt','mixed')

def coords(t):
    name=t['body']
    if name not in p.BODIES or name in ('Crusader','Pyro5'):raise ValueError()
    v=t['map']
    if not isinstance(v,dict):raise ValueError()
    x,y=v.get('lon'),v.get('lat')
    if not all(type(a) in (float,int) and math.isfinite(a) for a in (x,y)) or abs(x)>180 or abs(y)>90:raise ValueError()
    return dict(name=name,lon=x,lat=y,alt=None)

def geometry(t):
    return coords(t) if 'map' in t else trails.geo(t)

def project(t,fix):
    a=coords(t)
    n=a['name']
    if n!=fix['body']:return t
    if n not in trails.offsets and n not in trails.prefs:return None
    _,x,y,z,r,h=p.BODIES[n]
    # Undo the display offset and planet rotation exactly once.
    rot=360*((p.stamp(fix)-1577836800)%(h*3600))/(h*3600) if h else 0
    phi=math.radians(a['lat'])
    theta=math.radians(a['lon']-trails.prefs.get(n,0)+trails.offsets.get(n,0)+rot)
    u=r*math.cos(phi)
    return dict(body=n,zeit=fix['zeit'],x=x+u*math.cos(theta),y=y+u*math.sin(theta),z=z+r*math.sin(phi))

def guide(track,target,live,age):
    if not target or 'map' not in target:return track.guide(target,live,age)
    current=project(target,track.fix)
    ans=track.guide(current,live,age)
    if current is None and live and not track.reason and age<180:
        ans['hint']='Zuerst die Karte über „Ort zuordnen“ kalibrieren.'
    for k in ('height','slant','angle'):ans.pop(k,None)
    return ans
