import json,unittest,importlib.util
from pathlib import Path
ROOT=Path('/mnt/data/brick12_work/find-internet-now/frontend')
PATCH=Path(__file__).parent/'frontend/src'
spec=importlib.util.spec_from_file_location('audit',Path(__file__).parent/'national_page_family_audit.py')
audit=importlib.util.module_from_spec(spec);spec.loader.exec_module(audit)
class NationalFamilyTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):cls.report=audit.audit(ROOT)
 def test_all_page_families_audited(self):self.assertGreaterEqual(len(self.report['page_families']),8)
 def test_all_candidate_pages_have_intent(self):self.assertEqual(self.report['missing_primary_intent'],0)
 def test_state_overviews_have_source_lists(self):self.assertGreaterEqual(self.report['state_overviews'],50)
 def test_state_hero_links_use_approved_list(self):
  s=(PATCH/'pages/Area/AreaPages.jsx').read_text();self.assertIn('approvedStateCities.slice(0,8).map',s);self.assertNotIn('overview.cities.slice(0,8).map',s)
 def test_unmapped_reporting_operators_not_retail_links(self):
  s=(PATCH/'pages/Area/AreaPages.jsx').read_text();self.assertIn('FCC reporting operator',s);self.assertIn('research only',s)
 def test_zip_shopping_comparison_requires_brand(self):self.assertIn('Boolean(o?.consumerBrandId)',(PATCH/'pages/Zip/ZipSections.jsx').read_text())
 def test_comparison_link_uses_brand_id(self):self.assertIn('`/providers/${o.consumerBrandId}`',(PATCH/'components/comparison/Comparison.jsx').read_text())
 def test_baseline_impact_is_nonzero(self):self.assertGreater(self.report['state_hero_unapproved_links_before_fix'],0)
if __name__=='__main__':unittest.main()
