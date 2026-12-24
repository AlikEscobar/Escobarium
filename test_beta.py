import unittest
from unittest.mock import patch
import catalog,peilung


class Beta(unittest.TestCase):
    def setUp(self):
        self.ad=dict(id=14,id_item=5843,type='item',currency='UEC',unit='scu',operation='buy',
                     quality=947,price='7200000',date_expiration=200,is_sold_out=0)

    def test_listing(self):
        rows=catalog.listings([self.ad,self.ad],5843,100)
        self.assertEqual(len(rows),1)
        self.assertEqual((rows[0]['side'],rows[0]['price'],rows[0]['q']),('buy',7200000,947))

    def test_exclude(self):
        for k,bad in dict(price='nan',id_item=1,unit='unit',operation='exchange',currency='USD',
                          is_sold_out=1,type='service',date_expiration=100,id=0).items():
            with self.subTest(field=k):
                self.assertFalse(catalog.listings([{**self.ad,k:bad}],5843,100))

    def test_quality(self):
        self.assertIsNone(catalog.listings([{**self.ad,'quality':None}],5843,100)[0]['q'])

    def test_only_mineral_ids(self):
        with patch.object(catalog,'request') as remote:
            for n in ('5843',-1,None,0,False,999999):
                with self.assertRaises(ValueError):catalog.offers(n)
            remote.assert_not_called()

    def test_gem_price(self):
        row={'commodity_name':'Janalite','terminal_name':'Seraphim','price_sell':5000}
        self.assertEqual(catalog.market([], [row])[0][:2],['Janalite',0])

    def test_translation(self):
        self.assertEqual(peilung.detected(dict(ort='Никс / Никс I')),'Nyx I')
        self.assertEqual(peilung.detected(dict(ort='Деймар')),'Daymar')
        self.assertIsNone(peilung.detected(dict(ort='Деймар',ids='Nyx1')))
