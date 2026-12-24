"""Read-only public UEX data. No player, account or game data is sent."""
import json, math, re, time, urllib.request
from pathlib import Path

items = json.loads(Path(__file__).with_name('minerals.json').read_text('utf-8'))

def request(resource):
    req = urllib.request.Request('https://api.uexcorp.uk/2.0/'+resource,
                                 headers={'User-Agent':'Escobarium/1.5 Strudel/5.7', 'Accept':'application/json'})
    with urllib.request.urlopen(req,timeout=12) as res:
        data=json.loads(res.read(8000000))
    if data.get('status')!='ok' or not isinstance(data.get('data'),list):
        raise ValueError('UEX')
    return data['data']

def number(v, default=0):
    try:
        n=float(v)
        if math.isfinite(n) and 0<=n<=1e15:return n
    except (ValueError,TypeError,OverflowError):pass
    return default

def market(raw,ref):
    rows=[]
    for src,ls in enumerate([raw,ref]):
        for i in ls:
            name=re.sub(r' \((Raw|Ore)\)$','',i['commodity_name']).replace('Quantainium','Quantanium')
            if name not in items:continue
            mode=0 if not src or i['commodity_name'].endswith((' (Raw)',' (Ore)')) or items[name]['gem'] else 1
            price=number(i.get('price_sell'))
            if price and i.get('terminal_name'):
                rows.append([name,mode,i['terminal_name'],price,number(i.get('scu_sell'),None),number(i.get('date_modified'))])
    return rows

def refresh():
    result=market(request('commodities_raw_prices_all'),request('commodities_prices_all'))
    if not all(any(row[1]==m for row in result) for m in (0,1)):raise ValueError()
    return result

def listings(data,item,now):
    rows={}
    for i in data:
        if i.get('id_item')!=item or i.get('type')!='item' or i.get('operation') not in ('buy','sell'):continue
        if str(i.get('currency')).lower() not in ('uec','auec') or str(i.get('unit')).lower()!='scu':continue
        if str(i.get('is_sold_out'))!='0' or number(i.get('date_expiration'))<=now:continue
        price=number(i.get('price'))
        ident=int(number(i.get('id')))
        if not price or not ident:continue
        q=number(i.get('quality'))
        slug=i.get('slug') or ''
        if not isinstance(slug,str) or not re.fullmatch('[a-zA-Z0-9_-]{1,200}',slug):slug=''
        rows[ident]=dict(id=ident,slug=slug,side=i['operation'],price=price,q=q if 0<q<=1000 else None,
            end=number(i.get('date_expiration')),date=number(i.get('date_added')),
            title=str(i.get('title') or '')[:110],location=str(i.get('location') or '')[:64])
    return list(rows.values())

def offers(item):
    if type(item)!=int or not item or not any(item in (v['raw'],v['ref']) for v in items.values()):raise ValueError()
    rows=[]
    for side in ('buy','sell'):
        data=request(f'marketplace_listings?id_item={item}&operation={side}')
        rows.extend(x for x in listings(data,item,time.time()) if x['side']==side)
    return dict(offers=rows,stamp=int(time.time()))
