/** Owner-specified program requirements. Not carrier-confirmed authorization to collect credentials. */
const REQUIREMENTS=Object.freeze({'verizon-fios':'full-ssn','verizon-5g-home':'full-ssn',spectrum:'full-ssn','att-fiber':'full-ssn','att-internet-air':'full-ssn',optimum:'full-ssn','t-mobile-home-internet':'ssn-last4','t-mobile-fiber':'pin6',kinetic:'pin4'});
const BRAND_REQUIREMENTS=Object.freeze({verizon:'full-ssn',att:'full-ssn',spectrum:'full-ssn',optimum:'full-ssn',tmobile:'ssn-last4',metronet:'pin6',kinetic:'pin4'});
const ARCHIVE_ALIASES=Object.freeze({att:'att',tmobile:'metronet','tmobile-5g':'tmobile',verizon:'verizon'});
export const requestVerificationRequirement = (programId,brandId='') => Object.hasOwn(REQUIREMENTS,programId||'')?REQUIREMENTS[programId]:(!programId||Object.hasOwn(ARCHIVE_ALIASES,programId)&&ARCHIVE_ALIASES[programId]===brandId)&&Object.hasOwn(BRAND_REQUIREMENTS,brandId)?BRAND_REQUIREMENTS[brandId]:null;
// No credentials or identity values are captured in the existing lead endpoint.
export const verificationFollowUp = (programId,brandId='') => {const type=requestVerificationRequirement(programId,brandId);return type==='pin6'||type==='pin4'?`Your provider may ask you to create a ${type==='pin6'?6:4}-digit service PIN when confirming your request.`:type?'Your provider may require identity verification when confirming your request.':null;};
export const verificationTaskLabel = (programId,brandId='') => ({'full-ssn':'Provider identity verification (full SSN)','ssn-last4':'Provider identity verification (last four SSN)',pin6:'Provider-created service PIN follow-up (6 digits)',pin4:'Provider-created service PIN follow-up (4 digits)'})[requestVerificationRequirement(programId,brandId)]||'';

