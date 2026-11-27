import assert from "node:assert/strict";
import { test } from "node:test";
import { isZipIndexEligible } from "../src/seo/indexEligibility.js";

test("only supported direct local pages may be indexed", () => {
  assert.equal(isZipIndexEligible({dataStatus:"DIRECT",findings:[{id:1}]},{index_candidate:true},{decision:"QUALITY_CANDIDATE",selected:[{id:1}],evidence_fingerprint:"test-fingerprint"}),true);
  assert.equal(isZipIndexEligible({dataStatus:"DIRECT",findings:[{id:1}]},{index_candidate:true}),false);
  assert.equal(isZipIndexEligible({dataStatus:"DIRECT",findings:[{id:1}]},{index_candidate:false}),false);
  assert.equal(isZipIndexEligible({dataStatus:"DIRECT",findings:[]},{index_candidate:true}),false);
  assert.equal(isZipIndexEligible({dataStatus:"CONTEXT_ONLY",findings:[{id:1}]},{index_candidate:true}),false);
});
