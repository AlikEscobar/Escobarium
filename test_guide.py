import json,unittest
from pathlib import Path
from unittest.mock import patch
import insights,maptargets
root=Path(__file__).parent
def read(name,sep='='):
    return json.loads((root/name).read_text('utf8').split(sep,1)[1].rstrip(';\n'))

class Guide(unittest.TestCase):
    def test_tours(self):
        sites=read('worlds.js','const sites=')
        markers=read('markers.js')
        tours=read('tours.js')
        self.assertEqual(len(set((a['b'],a['n']) for a in tours)),24)
        for t in tours:
            b=t['b']
            name,x,y,_=sites[b][t['i']]
            self.assertEqual(name,t['n'])
            self.assertEqual(len(t['desc'].split('|')),5)
            self.assertTrue(all(t['desc'].split('|')))
            self.assertEqual(maptargets.coords(dict(body=b,map=dict(lon=x,lat=y)))['name'],b)
            self.assertTrue(any(r[1]=='qt' for r in markers[b]))
            worlds=json.loads((root/'worlds.js').read_text('utf8').split('=',1)[1].split('const sites')[0].strip().rstrip(';'))
            image=t['pic'] or (worlds[b]['key']+'.webp')
            self.assertEqual((root/'maps'/image).read_bytes()[8:12],b'WEBP')
            self.assertTrue(t['file'].startswith('https://starcitizen.tools/File:'))
    def test_offline(self):
        d=insights.inputs()
        self.assertTrue(all(x[2] is None for rows in d['rock'].values() for x in rows if x[0]=='Nyx I'))
        self.assertTrue(d['wiki']['Helix II Mining Laser']['ingredients'])
        self.assertEqual(d['market']['Titanium']['kind'],'Container')
        self.assertEqual(len(d['methods']),9)
    @patch('insights.get')
    def test_no_arbitrary_fetch(self,get):
        for mode in ('wiki','market','ore'):
            self.assertEqual(insights.read(dict(intel=mode,name='not a catalog entry')), {})
        get.assert_not_called()
    @patch('insights.get')
    def test_exact_product(self,get):
        get.return_value={'data':[{'name':'FR-76'}]}
        self.assertEqual(insights.read(dict(intel='wiki',name='FR-66')), {})
        get.return_value={'item':{'name':'Gold'}}
        self.assertEqual(insights.read(dict(intel='market',name='Titanium')), {})
    def test_missing_prices(self):
        d=insights.market(dict(as_of='2026-12-24',current={'lowest_ask':None},trend_30d=dict(daily=[{'date':'2026-12-23','lowest_ask':None}])))
        self.assertIsNone(d['price'])
        self.assertIsNone(d['trend'][0][1])
