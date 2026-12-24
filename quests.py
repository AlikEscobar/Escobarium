"""Private reminders. The native display receives up to five titles and places, never private notes."""
import json,re,secrets,unicodedata
from pathlib import Path
def key(name):
    raw=unicodedata.normalize("NFKC",name).casefold()
    raw=re.sub(r'[\W_]+','',raw)
    return {'nyxlevski':'levski','левски':'levski','левский':'levski','базаморейн':'moreinbase',
            'морейнбейс':'moreinbase','станцияруин':'ruinstation'}.get(raw,raw)

def clean(value,n,lines=False):
    if not isinstance(value,str):raise ValueError()
    v=value.strip()
    if not lines:v=" ".join(v.split())
    if len(v)>n or any(unicodedata.category(x) in ('Cc','Cs') and x not in '\n\t\r' for x in v):raise ValueError()
    return v
def fields(q):
    title=clean(q['title'],100)
    place=clean(q.get('place',''),64)
    if not title or (place and not key(place)):raise ValueError()
    return dict(title=title,place=place,note=clean(q.get('note',''),1200,True))

class Tasks:
    def __init__(self,file):
        self.file=Path(file)
        self.data=dict(items=[],pin='',show=True,auto=False,rev=0)
        self.error=False
        try:
            d=json.loads(self.file.read_text('utf-8-sig'))
            if not isinstance(d['items'],list) or type(d['rev'])!=int or type(d['show'])!=bool:raise ValueError()
            if type(d.setdefault('auto',False))!=bool:raise ValueError()
            ids=set()
            for item in d['items']:
                fields(item)
                if type(item['done'])!=bool or not re.fullmatch('[a-f0-9]{16}',item['id']) or item['id'] in ids:raise ValueError()
                ids.add(item['id'])
            if d['pin'] and d['pin'] not in ids:raise ValueError()
            self.data=d
        except FileNotFoundError:pass
        except (ValueError,TypeError,OSError,KeyError,AttributeError):self.error=True
    def action(self,a):
        if self.error:return dict(error='unreadable')
        op=a['quest']
        if op=='read':return self.data
        if a.get('rev')!=self.data['rev']:return dict(error='conflict')
        d=dict(self.data,items=[dict(q) for q in self.data['items']],rev=self.data['rev']+1)
        try:
            if op=='add':
                d['items'].insert(0,dict(fields(a),id=secrets.token_hex(8),done=False))
            elif op=='autostart':d['auto']=not d['auto']
            elif op=='toggle':d['show']=not d['show']
            else:
                q=next((x for x in d['items'] if x['id']==a.get('id')),None)
                if not q:return dict(error='missing')
                if op=='edit':q.update(fields(a))
                elif op=='pin' and not q['done']:d['pin']='' if d['pin']==q['id'] else q['id']
                elif op in ('done','remove'):
                    if d['pin']==q['id']:d['pin']=''
                    if op=='remove':d['items'].remove(q)
                    else:q['done']=not q['done']
                else:raise ValueError()
            tmp=self.file.with_suffix('.tmp')
            tmp.write_text(json.dumps(d,ensure_ascii=False,indent=2),'utf8')
            tmp.replace(self.file)
            self.data=d
        except (ValueError,TypeError,KeyError):return dict(error='invalid')
        except OSError:return dict(error='write')
        return d
    def current(self,live):
        d=self.data
        out=dict(rev=d['rev'],count=0,rows=[],id='',here=False,show=d['show'])
        active=[q for q in d['items'] if not q['done']]
        if not active:return out
        loc=set()
        if live and not live.get('qt'):
            for field in ('ort','ids','world'):
                loc.update(key(x) for x in (live.get(field) or '').split(' / ') if x)
        def local(q):return bool(q['place'] and key(q['place']) in loc)
        def order(q):return local(q),q['id']==d['pin']
        first=sorted(active,key=order,reverse=True)[:5]
        rows=[dict(id=q['id'],title=q['title'],place=q['place'],here=local(q),pinned=q['id']==d['pin']) for q in first]
        return dict(out,count=len(active),rows=rows,**rows[0])
