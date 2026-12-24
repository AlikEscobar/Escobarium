"""Strudel Navigation 5.2 · Windows client, loopback only."""
import os,time,threading as th,ctypes as ct,re,json,math,secrets
from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from datetime import datetime,timezone
import peilung as p, trails, hud, catalog, maptargets
try:
    import grpc
    from sc.game.telemetry.v1.api_pb2 import TelemetryStreamResponse as Frame
    sdk=True
except (ImportError,RuntimeError,OSError) as exc:
    sdk=False
    print('Telemetrie nicht geladen:',type(exc).__name__)
root=Path(__file__).resolve().parent
preferences=root/'language.txt'
locales=('de','ru','en','fr','es')
def language():
    try:
        lang=preferences.read_text('ascii').strip()
        if lang in locales:return lang
    except (OSError,ValueError):pass
    return 'de'
assets={f.name:f for f in root.iterdir() if f.suffix in ('.js','.css','.svg')}
assets.update({'maps/'+f.name:f for f in (root/'maps').glob('*.webp')})
lock=th.RLock()
state=dict(status='Getrennt',watch=False,rows=[],live={},rev=0)
last=fixtime=heartbeat=lastpoint=lastpath=0
channel=seq=track=None
history=trails.History(root/'Flugbahnen.sqlite3')
endpoint='127.0.0.1:2942'
method='/sc.game.telemetry.v1.GameTelemetryService/TelemetryStream'
def active():
    return state['status']=='Live' and time.monotonic()-last<1 and state['live']
destfile=root/'Ziele.json'
def load_destinations():
    if not destfile.exists():return dict(selected='',points=[])
    obj=json.loads(destfile.read_text('utf8'))
    for t in obj['points']:
        if t['body'] not in p.BODIES or not t['name'] or not t['id']:raise ValueError()
        p.stamp(t)
        if "map" in t:
            maptargets.coords(t)
            continue
        if not abs(p.relative(t,p.BODIES[t['body']])[1])<=20000:raise ValueError()
    return obj
dest_error=''
try:db=load_destinations()
except Exception:
    db=dict(selected='',points=[])
    dest_error='Ziele.json ist unlesbar. Datei sichern und prüfen.'
def destination(a):
    global db
    with lock:
        if dest_error:return dict(error=dest_error)
        change=dict(points=db['points'][:],selected=db['selected'],folders=db.get('folders',[])[:])
        action=a['dest']
        if action=='read':return db
        folder=a.get('folder','')
        name=str(a.get('name','')).strip()[:55]
        note=str(a.get('note','')).strip()[:1200]
        icon=a.get('icon','pin')
        access=a.get('access','unknown')
        if icon not in maptargets.symbols or access not in maptargets.access:raise ValueError()
        if folder and not any(x['id']==folder for x in change['folders']):return dict(error='Ordner fehlt.')
        if action in ('folder','relabel','drop'):
            folders=change['folders']
            old=next((x for x in folders if x['id']==a.get('id')),None)
            if action!='folder' and not old:return dict(error='Ordner nicht gefunden.')
            if action=='drop':
                if any(x['parent']==old['id'] for x in folders) or any(t.get('folder')==old['id'] for t in db['points']):return dict(error='Nur leere Ordner lassen sich löschen.')
                folders.remove(old)
            else:
                parent=old['parent'] if old else folder
                if not name or any(x!=old and x['parent']==parent and x['name'].casefold()==name.casefold() for x in folders):return dict(error='Name fehlt oder ist hier schon vergeben.')
                if old:folders[folders.index(old)]=dict(old,name=name)
                else:folders.append(dict(id=secrets.token_hex(8),parent=parent,name=name))
        elif action=='map':
            if not name:return dict(error='Bitte Namen eingeben.')
            point=maptargets.coords(a)
            body=point['name']
            t=dict(id=secrets.token_hex(8),name=name,folder=folder,note=note,
                   body=body,system=p.BODIES[body][0],quelle='Karte',icon=icon,access=access,
                   zeit=datetime.now(timezone.utc).isoformat(timespec='milliseconds'),
                   map=dict(lon=point['lon'],lat=point['lat']))
            change['points'].insert(0,t)
            if a.get('choose',True):change['selected']=t['id']
        elif action=='save':
            r=next((row for row in state['rows'] if row['uid']==a.get('uid')),None)
            if not r or r.get('uid')!=a.get('uid'):return dict(error='Messung gewechselt. Erneut versuchen.')

            why=p.ground_issue(r)
            if why:return dict(error=why)
            if not active() or not track or track.reason or time.monotonic()-fixtime>60 or r is not state['rows'][0]:return dict(error='Neue Messung mit /showlocation erforderlich.')
            name=str(a.get('name','')).strip()[:55]
            if not name:return dict(error='Bitte Namen eingeben.')
            t={k:r[k] for k in ('x','y','z','zeit','body','system','quelle')}
            t.update(id=secrets.token_hex(8),name=name,folder=folder,note=note,icon=icon,access=access)
            change['points'].insert(0,t)
            if a.get('choose',True):change['selected']=t['id']
        elif action=='rename':
            name=str(a.get('name','')).strip()[:55]
            if not name:return dict(error='Name fehlt.')
            change['points']=[dict(t,name=name,note=note,folder=folder,icon=icon,access=access) if t['id']==a.get('id') else t for t in change['points']]
        elif action in ('select','remove'):
            uid=a.get('id')
            if uid and not any(t['id']==uid for t in db['points']):return dict(error='Ziel existiert nicht mehr.')
            if action=='remove':
                change['points']=[t for t in change['points'] if t['id']!=uid]
                if uid==change['selected']:change['selected']=''
            else:change['selected']=uid or ''
        if change!=db:
            tmp=destfile.with_suffix('.tmp')
            tmp.write_text(json.dumps(change,ensure_ascii=False,indent=2),'utf8')
            tmp.replace(destfile)
            db=change
        return db


def route():
    target=next((x for x in db['points'] if x['id']==db['selected']),None)
    r=state['rows'][0] if state['rows'] else None
    d=active() or {}
    age=time.monotonic()-fixtime
    g=maptargets.guide(track,target,d,age) if r and track else dict(hint='Im Spiel /showlocation eingeben.')
    g['selected']=db['selected']
    g['issue']=p.ground_issue(r) if r and track else 'Erst im Spiel /showlocation eingeben.'
    if g['issue']==p.MISMATCH:g['mismatch']=[r['system']+' / '+r['body'],r.get('ort') or p.mismatch(r,r)]
    if not g['issue'] and d and age<180 and not track.reason:
        g['geo']=trails.geo(track.fix)
        g['anchor']=trails.geo(r)
    if not g.get('geo') and not g['issue']:g['issue']=g.get('hint') or 'Neue Messung mit /showlocation erforderlich.'
    return g

def hud_read(a):
    with lock:
        live=active() or {}
        target=next((x['name'] for x in db['points'] if x['id']==db['selected']),'')
        return hud.lines(live,route() if live else {},target,None,a['lang'],a['demo'])

def invalidate(reason):
    if track and not track.reason:track.reason=reason

def frame_data(f):
    v=f.vehicle.state
    i=v.flight.instruments
    d=dict(frame=f.header.sequence,utc_ms=f.header.game_time_unix_ms,
      ids=' / '.join(n.id for n in f.actor.state.location.hierarchy),ort=' / '.join(n.display_name or n.id for n in f.actor.state.location.hierarchy),
      schiff=v.name or v.class_name,shipClass=v.class_name)
    settings=v.flight.settings
    d.update(qt=v.quantum_travel.state==4,landed=v.flight.state.is_landed,
             decoupled=settings.HasField('ifcs_coupled') and not settings.ifcs_coupled.active)
    if v.flight.HasField('instruments'):
        d.update(kurs=i.heading,tempo=i.speed,radar=i.radar_altitude,vertikal=i.vertical_speed_indicator,
          hoehe=i.altitude if i.HasField('altitude') else None)
    return {k:v for k,v in d.items() if not isinstance(v,float) or math.isfinite(v)}

def update(d,now):
    global last,lastpoint,lastpath
    d['world']=p.detected(d)
    if track and state['rows'] and not track.reason:
        if now-last>1:invalidate('Datenlücke.')
        elif now-fixtime>180:invalidate('Messung veraltet.')
        elif d.get('qt') or p.conflict(track.fix,d):invalidate('Flugkontext gewechselt.')
        elif any(abs(d.get(k) or 0)>v for k,v in (('tempo',3000),('vertikal',3000),('kurs',720),('hoehe',1e8),('radar',1e8))):invalidate('Unplausible Flugwerte.')
        elif (d.get('radar') or 0)>10000:invalidate('Zu hoch oder an einer Station.')
        else:
            track.step(d,now-max(last,fixtime))
            if not track.reason and state['watch'] and track.path>lastpath+.5 and (now-lastpoint>=.8 or track.path-lastpath>=120):
                history.record(trails.geo(track.fix),False,track.path-lastpath)
                lastpath,lastpoint=track.path,now
    if track and not track.reason and not d.get('qt'):
        d['world']=track.fix.get('body')
    last=now
    state.update(status='Live',live=d)

def worker(ch,pw):
    try:
        rpc=ch.unary_stream(method,response_deserializer=Frame.FromString)
        for f in rpc(b'',metadata=(('authorization','Bearer '+pw),)):
            d=frame_data(f)
            with lock:
                if ch is not channel:return
                if d.get('frame')==state['live'].get('frame'):continue
                update(d,time.monotonic())
        msg='Stream beendet'
    except grpc.RpcError as e:
        msg={'UNAUTHENTICATED':'Passphrase prüfen','UNAVAILABLE':'Spiel oder Telemetrie nicht erreichbar','RESOURCE_EXHAUSTED':'Kurz warten und erneut verbinden'}.get(e.code().name,e.code().name)
    except Exception as e:
        print('Stream:',type(e).__name__)
        msg='Empfangsfehler'
    with lock:
        if ch is channel:
            state.update(status=msg,live={})
            invalidate('Verbindung geändert.')

def connect(pw):
    global channel
    invalidate('Verbindung geändert.')
    old=channel
    channel=None
    if old:old.close()
    state.update(status='Getrennt',live={})
    if pw:
        if not sdk:
            state.update(status='SDK offline')
            return
        channel=grpc.insecure_channel(endpoint,options=[('grpc.enable_http_proxy',0)])
        state.update(status='Verbinde …')
        th.Thread(target=worker,args=(channel,pw),daemon=True).start()

num=r'([-+]?\d+(?:\.\d+)?)'
pattern=re.compile(r'Coordinates:\s*x:\s*'+num+r'\s+y:\s*'+num+r'\s+z:\s*'+num,re.I)
def capture(s,source):
    global fixtime,track,lastpoint,lastpath
    with lock:
        m=pattern.fullmatch(s.strip())
        if not m or any(abs(float(x))>1e16 for x in m.groups()):return False
        now=time.monotonic()
        age=round(1000*(now-last))
        d=(active() or {}) if age<=500 and source=='Auto' else {}
        row=dict(zeit=datetime.now(timezone.utc).isoformat(timespec='milliseconds'),quelle=source,**dict(zip('xyz',m.groups())),alter_ms=age if d else None,**d)
        p.classify(row)
        row['uid']=secrets.token_hex(6)
        fixtime=now
        prev=track
        track=p.Track(row)
        issue=p.ground_issue(row)
        if issue:track.reason=issue
        if not track.reason:
            if prev and not prev.reason and prev.fix.get('body')==row.get('body'):
                track.miss=p.solve(row,prev.fix)['distance']
            if state['watch']:history.record(trails.geo(row),True,0)
            lastpath,lastpoint=0,now
            state['live']['world']=row['body']
        state['rows'].insert(0,row)
        del state['rows'][2500:]
        state['rev']+=1
        return True
if os.name=='nt':
    u=ct.windll.user32
    k=ct.windll.kernel32
    u.GetClipboardData.restype=k.GlobalLock.restype=ct.c_void_p
    for fn in (k.GlobalLock,k.GlobalUnlock,k.GlobalSize):fn.argtypes=[ct.c_void_p]
    k.GlobalSize.restype=ct.c_size_t
def monitor():
    global seq
    while True:
        time.sleep(.08)
        with lock:
            if time.monotonic()-heartbeat>12 and state['watch']:
                state['watch']=False
                invalidate('Erfassung aus.')
            if not state['watch']:continue
            n=u.GetClipboardSequenceNumber()
            if seq==n or not u.OpenClipboard(None):continue
            try:
                seq=n
                h=u.GetClipboardData(13)
                if h and 0<k.GlobalSize(h)<=2048:
                    p=k.GlobalLock(h)
                    if p:
                        try:capture(ct.wstring_at(p,k.GlobalSize(h)//2).split(chr(0))[0],'Auto')
                        finally:k.GlobalUnlock(h)
            finally:u.CloseClipboard()

cache=[]
price_lock=th.Lock()
token=secrets.token_hex(24)
class Handler(BaseHTTPRequestHandler):
    def log_message(self,*a):pass
    def send(self,b,t='application/json'):
        self.send_response(200)
        self.send_header('Content-Type',t+('' if t.startswith('image/') else '; charset=utf-8'))
        self.send_header('Cache-Control','private, max-age=86400' if t=='image/webp' else 'no-store')
        self.send_header('X-Frame-Options','DENY')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Referrer-Policy','no-referrer')
        self.send_header('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'")
        self.send_header('Content-Length',str(len(b)))
        self.end_headers()
        try:self.wfile.write(b)
        except (BrokenPipeError,ConnectionResetError):pass
    def do_GET(self):
        if self.headers.get('Host')!=host:return self.send_error(404)
        f=assets.get(self.path[1:])
        if f:return self.send(f.read_bytes(),{'.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp'}[f.suffix])
        if self.path!='/'+token:return self.send_error(404)
        self.send((root/'index.html').read_bytes().replace(b'PREF',language().encode()),'text/html')
    def do_POST(self):
        if self.path!='/'+token or self.headers.get('Origin')!='http://'+host or self.headers.get('Host')!=host:return self.send_error(403)
        try:
            n=int(self.headers.get('Content-Length',0))
            if not 0<n<=16*1024*1024:raise ValueError()
            a=json.loads(self.rfile.read(n))
            if not isinstance(a,dict):raise ValueError()
            if 'market' in a:
                with price_lock:
                    if not cache or time.monotonic()-cache[0]>1800:
                        data=catalog.refresh()
                        if not data:raise ValueError()
                        cache[:]=[time.monotonic(),data]
                    result=dict(prices=cache[1])
                data=json.dumps(result).encode()
            else:
                with lock:data=json.dumps(handle(a),allow_nan=False).encode()
        except Exception as ex:
            print('Anfrage:',type(ex).__name__,flush=True)
            data=b'{"ok":false,"error":"Abruf oder Speichern fehlgeschlagen."}'
        self.send(data)

def handle(a):
    global seq,heartbeat,track
    heartbeat=time.monotonic()
    if 'trail' in a:
        if a['trail'] in ('clear','import') and track and a.get('world')==track.fix.get('body') and not track.reason:return dict(error='active')
        return history.action(a)
    if 'mapSetting' in a:
        name=a['mapSetting']
        if a.get('value') is not None:
            snap=route()
            if not snap.get('anchor') or snap['anchor']['name']!=name or snap['age']>=90 or a.get('uid')!=state['rows'][0]['uid']:raise ValueError()
        trails.save(name,a['value'])
        return dict(ok=True)
    if 'language' in a:
        if a['language'] not in locales:raise ValueError()
        preferences.write_text(a['language'],'ascii')
        return dict(ok=True)
    if isinstance(a.get('hud'),dict):return hud.configure(a['hud'])
    if 'dest' in a:
        result=destination(a)
        if 'points' in result:return {**result,'points':[dict(t,geo=maptargets.geometry(t)) for t in result['points']]}
        return result
    ok=True
    if 'pw' in a:
        state['watch']=False
        connect(str(a['pw']))
    if 'watch' in a and os.name=='nt':
        seq=u.GetClipboardSequenceNumber()
        state['watch']=bool(a['watch'])
        if not state['watch']:invalidate('Erfassung aus.')
    if 'point' in a:ok=capture(a['point'],'Manuell')
    if a.get('clear'):
        track=None
        state['rows'].clear()
        state['rev']+=1
    r=dict(state,mapPrefs=trails.prefs,history={k:history.summary(k) for k in p.BODIES},storageError=history.err or trails.corrupt,nav=route(),ok=ok,age=round((time.monotonic()-last)*1000))
    if a.get('rev')==r['rev']:del r['rows']
    if a.get('stop'):
        state['watch']=False
        connect('')
        th.Thread(target=server.shutdown,daemon=True).start()
    return r
if __name__=='__main__':
    server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
    host='127.0.0.1:'+str(server.server_port)
    url='http://'+host+'/'+token
    print('Strudel 5.2  /  Navigation\nFenster offen lassen. Zum Beenden Strg+C. Lokale Adresse nicht teilen.\n'+url,flush=True)
    if os.name=='nt':
        th.Thread(target=monitor,daemon=True).start()
        hud.cfg['lang']=locales.index(language())
        th.Thread(target=hud.run,args=(hud_read,),daemon=True).start()
        os.startfile(url)
    try:server.serve_forever()
    except KeyboardInterrupt:pass
    finally:
        with lock:
            connect('')
            if hasattr(history,'db'):history.db.close()
        server.server_close()

