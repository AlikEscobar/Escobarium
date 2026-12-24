import json,re,urllib.request
def market(raw,ref):
    def name(i):return re.sub(r' \((Raw|Ore)\)$','',i['commodity_name']).replace('Quantainium','Quantanium')
    names=set(map(name,raw))
    return [[name(i),mode,i['terminal_name'],i['price_sell'],i.get('scu_sell'),i.get('date_modified')] for mode,ls in enumerate([raw,ref]) for i in ls if name(i) in names and i['price_sell']>0]
def refresh():
    def get(n):
        with urllib.request.urlopen(urllib.request.Request('https://api.uexcorp.uk/2.0/commodities_'+n+'prices_all',headers={'User-Agent':'Strudel-Navigation/5.2','Accept':'application/json'}),timeout=15) as res:return json.load(res)['data']
    return market(get('raw_'),get(''))
