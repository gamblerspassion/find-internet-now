import json, unittest
from pathlib import Path
F=Path(__file__).resolve().parents[1]
class Integration(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.a=json.loads((F/'reports/INTEGRATED_NATIONAL_PAGE_FAMILIES_AUDIT.json').read_text())
  cls.seo=json.loads((F/'reports/SEO_PUBLICATION_AUDIT.json').read_text())
 def test_route_totals(self):
  ledger=json.loads((F/'reports/FIN_CURRENT_RELEASE_LEDGER_2026-11-25.json').read_text());current=ledger['current'];self.assertEqual(self.a['page_owner_rows'],ledger['historical']['ownerLedgerRows']);self.assertEqual(current['lockedCandidates'],current['sourceReviewEligible']+current['lookupOnly']);self.assertEqual(current['lockedCandidates'],sum(current['familyCounts'].values()));self.assertEqual(current['approvedPaths'],0)
 def test_no_missing_intents(self):self.assertEqual(self.a['missing_primary_intent'],0)
 def test_source_for_every_route(self):self.assertEqual(self.a['missing_evidence_or_purpose'],0)
 def test_state_overviews(self):self.assertEqual(self.a['state_overviews'],55)
 def test_approved_state_city_links(self):
  s=(F/'src/pages/Area/AreaPages.jsx').read_text();self.assertIn('approvedStateCities.slice(0,5).map',s);self.assertNotIn('overview.cities.slice(0,5).map',s)
 def test_research_operator_label(self):self.assertIn('FCC reporting operator',(F/'src/pages/Area/AreaPages.jsx').read_text())
 def test_zip_shopping_requires_brand(self):self.assertIn('Boolean(o?.consumerBrandId)',(F/'src/pages/Zip/ZipSections.jsx').read_text())
 def test_brand_comparison_routes(self):self.assertIn('`/providers/${o.consumerBrandId}`',(F/'src/components/comparison/Comparison.jsx').read_text())
if __name__=='__main__':unittest.main()
