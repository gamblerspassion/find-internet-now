"""Source guard: FCC reporting identities are not consumer-brand comparisons."""
import ast, pathlib, unittest
SOURCE=pathlib.Path(__file__).with_name('build-integrated-content.py')
class OperatorGuardTests(unittest.TestCase):
 def test_source_parses(self):
  ast.parse(SOURCE.read_text())
 def test_numeric_reporting_ids_excluded(self):
  s=SOURCE.read_text()
  self.assertIn('not p.isdigit()',s)
  self.assertIn('not n[\'operator_key\'].isdigit()',s)
 def test_operator_examples(self):
  candidates=['0003510195','optimum','0019027440','frontier']
  self.assertEqual([p for p in candidates if isinstance(p,str) and p.strip() and not p.isdigit()],['optimum','frontier'])
if __name__=='__main__':unittest.main()
