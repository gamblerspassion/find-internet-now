/** Owner-specified program requirements. Not carrier-confirmed authorization to collect credentials. */
const REQUIREMENTS=Object.freeze({'verizon-fios':'full-ssn','verizon-5g-home':'full-ssn',spectrum:'full-ssn','att-fiber':'full-ssn','att-internet-air':'full-ssn',optimum:'full-ssn','t-mobile-home-internet':'ssn-last4','t-mobile-fiber':'pin6',kinetic:'pin4'});
export const requestVerificationRequirement = programId => Object.hasOwn(REQUIREMENTS,programId||'')?REQUIREMENTS[programId]:null;
// No credentials or identity values are captured in the existing lead endpoint.
export const verificationFollowUp = programId => {const type=requestVerificationRequirement(programId);return type==='pin6'||type==='pin4'?'Your provider may ask you to create a service PIN when confirming your request.':type?'Your provider may require identity verification when confirming your request.':null;};
