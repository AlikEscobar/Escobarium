"""Public item lookups initiated explicitly in the reference pages."""
from pathlib import Path
import json,re,time,urllib.request,urllib.parse,functools,math

def numeric(v):
    if v is None or isinstance(v,bool):return None
    n=float(v)
    return n if math.isfinite(n) else None

@functools.lru_cache(maxsize=96)
def fetch(url,period):
    req=urllib.request.Request(url,headers={'Accept':'application/json','User-Agent':'Escobarium/1.5 (Star Citizen fan guide)'})
    with urllib.request.urlopen(req,timeout=6) as r:
        return json.loads(r.read(3000000))

def get(url):return fetch(url,int(time.time()/1800))
def normalize(v):return v.replace('Quantainium','Quantanium').removesuffix(' (Raw)').removesuffix(' (Ore)')
def ore(row):
    return [numeric(row.get(k)) for k in ('qualityMin','qualityMax','rawSell','refinedSell')]

def market(row):
    return dict(date=row['as_of'][:10],price=numeric(row['current']['lowest_ask']),
        trend=[[p['date'],numeric(p.get('lowest_ask'))] for p in row['trend_30d']['daily'][-30:]])

def item(row,blue=None):
    info=dict(version=row['version'],mass=numeric(row.get('mass')),craft=row.get('is_craftable'),slug=row['slug'])
    if blue and blue['output_item_uuid']==row['uuid'] and blue['game_version']==row['version']:
        info.update(seconds=blue.get('craft_time_seconds'),ingredients=[
           [r['name'],numeric(r.get('quantity_scu')),numeric(r.get('quantity'))] for r in blue['ingredients']])
    return info

@functools.lru_cache(maxsize=1)
def inputs():
    return json.loads(Path(__file__).with_name('fielddata.js').read_text('utf8').split('=',1)[1])

def read(q):
    name=q.get('name')
    mode=q.get('intel')
    if not isinstance(name,str) or not name or len(name)>140:return {}
    db=inputs()
    if mode=='wiki' and name in db['parts']:
        data=get('https://api.star-citizen.wiki/api/items?filter%5Bname%5D='+urllib.parse.quote(name,safe=''))
        matches=[a for a in data['data'] if a['name']==name]
        if len(matches)==1:
            row=matches[0]
            bp=next(iter(row.get('blueprint') or []),{}).get('uuid','')
            blue=None
            if re.fullmatch('[a-fA-F0-9-]{36}',bp):
                blue=get('https://api.star-citizen.wiki/api/blueprints/'+bp)['data']
            return item(row,blue)
    if mode=='market' and name in db['market']:
        slug=db['market'][name]['slug']
        if re.fullmatch('[a-z0-9-]+',slug):
            data=get('https://api.sc-market.space/api/public/prices/'+slug+'.json')
            if data['item']['name']==name and data['item']['slug']==slug:return market(data)
    if mode=='ore' and name in db['ores']:
        rows=get('https://citizenhq.space/api/v1/mining/ores')
        match=next((r for r in rows if normalize(r['name'])==name),None)
        if match:
            out=dict(hq=ore(match))
            idx=db['ids'].get(name)
            if type(idx)==int:
                try:
                    data=get('https://citizenhq.space/api/v1/mining/yields/'+str(idx))
                    out['stations']=[[r['terminalName'],r['system'],numeric(r['value'])] for r in data if normalize(r['commodityName'])==name and numeric(r['value']) is not None]
                except (OSError,ValueError,TypeError,KeyError):pass
            return out
    return {}
