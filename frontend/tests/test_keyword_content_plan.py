import importlib.util
from pathlib import Path
import unittest
ROOT=Path(__file__).resolve().parent.parent
module=ROOT/'scripts/build-keyword-content-plan.py'
spec=importlib.util.spec_from_file_location('keyword_content_plan',module)
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)

class KeywordRoutingTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls): cls.cat=m.make_catalog()
 def r(cls,raw,rel='buyer'):
  zips,aliases,states,names,provider_city=cls.cat
  return m.resolve(m.norm(raw),raw,rel,aliases,states,names,provider_city,zips)
 def test_geo_homonyms_dont_steal_commercial_searches(self):
  for raw,bad in [('internet providers near me','/internet/me'),('t mobile home internet plans','/internet/al/mobile/tmobile'),('high speed fiber internet','/internet/nc/speed'),('internet cost','/internet/tx/cost'),('check internet availability','/internet/va/check'),('internet at my house','/internet/nm/house'),('internet carriers near me','/internet/ok/carrier'),('earthlink internet','/internet/tx/earth')]:
   with self.subTest(raw=raw):self.assertNotEqual(self.r(raw)[2],bad)
 def test_known_purchase_search_routes(self):
  cases={'internet providers near me':'/find','xfinity internet 77002':'/zip/77002','internet providers in houston tx':'/internet/tx/houston','t mobile home internet plans':'/providers/tmobile','spectrum internet':'/providers/spectrum'}
  for raw,url in cases.items():
   with self.subTest(raw=raw):self.assertEqual(self.r(raw)[2],url)
 def test_phone_plan_is_not_home_internet(self):
  self.assertEqual(self.r('t mobile cell phone plans')[0],'excluded')
  self.assertNotEqual(self.r('t mobile 5g home internet plans')[0],'excluded')
 def test_city_homonym_requires_explicit_place_grammar(self):
  self.assertNotEqual(self.r('t mobile plans')[2],'/internet/al/mobile/tmobile')
  self.assertEqual(self.r('internet providers in mobile al')[2],'/internet/al/mobile')

if __name__=='__main__':unittest.main()
