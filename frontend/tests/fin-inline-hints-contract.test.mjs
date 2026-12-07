import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const checkout=fs.readFileSync(new URL('../src/components/checkout/OnlineRequestDialog.jsx',import.meta.url),'utf8');
const identity=fs.readFileSync(new URL('../src/components/checkout/IdentityEntryPreview.jsx',import.meta.url),'utf8');
test('identity field shows only the requested non-numeric mask, without prefilled sample digits',()=>{
 assert.match(identity,/placeholder="XXX-XX-XXXX"/);
 assert.doesNotMatch(identity,/placeholder="123-45-6789"/);
 assert.match(identity,/formatPreviewIdentity\(e.target.value\)/);
});
test('phone and DOB completion hints are blur-only, suppressed on focus and keystrokes',()=>{
 for(const key of ['phone','dob']){
  assert.ok(checkout.includes('fieldWarnings.'+key+'&&'),'hint gated on blurred warning: '+key);
  assert.ok(checkout.includes('aria-invalid={fieldWarnings.'+key+'}'),'accessibility warning gated on blur: '+key);
  assert.ok(checkout.includes('onFocus={()=>setFieldWarnings(w=>({...w,'+key+':false}))}'),'focus clears hint: '+key);
  assert.ok(checkout.includes('setFieldWarnings(w=>({...w,'+key+':false}));'),'typing clears hint: '+key);
  assert.ok(checkout.includes('onBlur={e=>setFieldWarnings(w=>({...w,'+key+':!!e.currentTarget.value&&!valid'),'blur shows invalid nonempty entry: '+key);
 }
 assert.ok(checkout.includes('setFieldWarnings({phone:false,dob:false})'),'closed/reopened dialogs reset warnings');
 assert.match(checkout,/const completeContact=Boolean\(/,'submit readiness still uses exact original validation');
});
