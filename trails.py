"""Local planet-fixed route history. A fix starts a new segment (never join jumps)."""
import math,json,sqlite3,time
from pathlib import Path
import peilung as p
root=Path(__file__).parent
offsets=json.loads((root/'Phasen.json').read_text('utf8'))
settings=root/'Karte.json'
try:
    raw=json.loads(settings.read_text('utf8'))
    prefs={k:v for k,v in raw.items() if k in p.BODIES and type(v) in (float,int) and abs(v)<=360}
    corrupt=False
except FileNotFoundError:prefs={};corrupt=False
except Exception:prefs={};corrupt=True
def save(name,value):
    if corrupt or name not in p.BODIES:raise ValueError()
    cp=prefs.copy()
    if value is None:cp.pop(name,None)
    elif type(value) in (float,int) and abs(value)<=360:cp[name]=value
    else:raise ValueError()
    tmp=settings.with_suffix('.tmp')
    tmp.write_text(json.dumps(cp),'utf8')
    tmp.replace(settings)
    prefs.clear()
    prefs.update(cp)

def geo(row):
    name=row['body']
    b=p.BODIES[name]
    (x,y,z),alt=p.relative(row,b)
    d=b[5]*3600
    rot=360*((p.stamp(row)-1577836800)%d)/d if d else 0
    return {'name':name,'lon':(math.degrees(math.atan2(y,x))-rot-offsets.get(name,0)+180)%360-180,
            'lat':math.degrees(math.atan2(z,math.hypot(x,y))),'alt':alt}

def valid(point):
    if not isinstance(point,list) or len(point)!=4:return False
    x,y,f,d=point
    return all(type(a) in (int,float) and math.isfinite(a) for a in point) and abs(x)<=180 and abs(y)<=90 and type(f)==int and 0<=f<=3 and 0<=d<=70000000

class History:
    def __init__(self,path):
        self.err=False; self.ver={n:0 for n in p.BODIES};self.stats={}
        try:
            self.db=sqlite3.connect(path,timeout=1,check_same_thread=False)
            self.db.executescript('''PRAGMA journal_mode=WAL;
            PRAGMA synchronous=NORMAL;
            CREATE TABLE IF NOT EXISTS track(id INTEGER PRIMARY KEY AUTOINCREMENT,body TEXT NOT NULL,lon REAL,lat REAL,flag INTEGER,dist REAL);
            CREATE INDEX IF NOT EXISTS by_body ON track(body,id);''')
            if 'stamp' not in {r[1] for r in self.db.execute('PRAGMA table_info(track)')}:
                self.db.execute('ALTER TABLE track ADD COLUMN stamp INTEGER')
            if 'fix_age' not in {r[1] for r in self.db.execute('PRAGMA table_info(track)')}:
                self.db.execute('ALTER TABLE track ADD COLUMN fix_age INTEGER')
            self.stats={n:[i,c,d] for n,i,c,d in self.db.execute('SELECT body,max(id),count(*),sum(dist) FROM track GROUP BY body')}
        except sqlite3.Error:self.err=True

    def summary(self,n):
        return [self.ver.get(n,0),*self.stats.get(n,[0,0,0])]

    def store(self,name,pts,split=True,stamps=None,ages=None):
        if self.err or name not in self.ver or not pts or len(pts)>250000 or not all(map(valid,pts)):raise ValueError()
        if stamps is None:stamps=[None]*len(pts)
        if not isinstance(stamps,list) or len(stamps)!=len(pts) or any(t is not None and
            (type(t)!=int or not 946684800<=t<=4102444800) for t in stamps):raise ValueError()
        if ages is None:ages=[None]*len(pts)
        if not isinstance(ages,list) or len(ages)!=len(pts) or any(t is not None and
            (type(t)!=int or not 0<=t<=2147483647) for t in ages):raise ValueError()
        if split or name not in self.stats:
            pts[0][2]|=2
            pts[0][3]=0
        with self.db:
            self.db.executemany('INSERT INTO track(body,lon,lat,flag,dist,stamp,fix_age) VALUES(?,?,?,?,?,?,?)',((name,*a,t,s) for a,t,s in zip(pts,stamps,ages)))
            current=self.db.execute('SELECT last_insert_rowid()').fetchone()[0]
        _,count,total=self.stats.get(name,[0,0,0])
        self.stats[name]=[current,count+len(pts),total+sum(t[3] for t in pts)]

    def record(self,loc,fix,dist,age=0):
        if self.err:return
        try:self.store(loc['name'],[[round(loc['lon'],8),round(loc['lat'],8),3 if fix else 0,round(dist,3)]],fix,[int(time.time())],[max(0,age)])
        except (sqlite3.Error,ValueError):self.err=True

    def action(self,a):
        n=a.get('world')
        if self.err or n not in self.ver:raise ValueError()
        if a['trail']=='import':
            self.store(n,a['points'],stamps=a.get('stamps'),ages=a.get('ages'))
        elif a['trail']=='clear':
            if a.get('rev')!=self.summary(n)[:2]:return dict(error='changed')
            with self.db:self.db.execute('DELETE FROM track WHERE body=?',(n,))
            self.ver[n]+=1
            self.stats.pop(n,None)
        elif a['trail']!='read':raise ValueError()
        v,last,count,dist=self.summary(n)
        cursor=a.get('after',0) if a.get('generation')==v else 0
        if type(cursor)!=int or cursor<0 or cursor>last:cursor=0
        data=self.db.execute('SELECT id,lon,lat,flag,dist,stamp,fix_age FROM track WHERE body=? AND id>? ORDER BY id LIMIT 12000',(n,cursor)).fetchall()
        return dict(world=n,generation=v,after=cursor,last=data[-1][0] if data else cursor,meta=[v,last,count,dist],points=[r[1:5] for r in data],stamps=[r[5] for r in data],ages=[r[6] for r in data])

