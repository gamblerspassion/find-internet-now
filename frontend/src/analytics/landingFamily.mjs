/** Bounded, shared first-touch classification; never retains a raw URL or query. */
export const LANDING_FAMILIES=Object.freeze(['home','zip','city','state','neighborhood','provider-city','provider-state','provider','comparison','intent','commercial','service','local-guide','tools','research','original-study','availability','technology','other']);
export const safeLandingFamily=value=>LANDING_FAMILIES.includes(value)?value:'other';
const commercial=new Set('cable-internet internet-tv-bundles satellite-internet internet-for-apartments prepaid-internet internet-installation unlimited-internet low-income-internet internet-for-streaming best-internet cheap-internet internet-deals fastest-internet gigabit-internet rural-internet internet-for-gaming internet-for-remote-work fiber-internet 5g-home-internet no-contract-internet internet-mobile-bundles'.split(' '));
const tools=new Set('internet-speed-test internet-speed-calculator internet-cost-calculator internet-plan-comparison'.split(' '));
const studies=new Set('broadband-footprint-thresholds wireless-alternatives-to-wired-broadband gigabit-tier-reporting-depth'.split(' '));
export function landingFamily(path=''){
 if(typeof path!=='string')return 'other';
 const p=path.replace(/\/+$/,'')||'/';
 if(p==='/')return 'home';
 if(/^\/zip\/\d{5}$/.test(p))return 'zip';
 if(/^\/internet\/[a-z]{2}\/[a-z0-9-]+\/areas\/[a-z0-9-]+$/.test(p))return 'neighborhood';
 if(/^\/internet\/[a-z]{2}\/[a-z0-9-]+\/[a-z0-9-]+$/.test(p))return 'provider-city';
 if(/^\/internet\/[a-z]{2}\/[a-z0-9-]+$/.test(p))return 'city';
 if(/^\/internet\/[a-z]{2}$/.test(p))return 'state';
 if(/^\/local-guides\/[a-z]{2}\/[a-z0-9-]+\/[a-z0-9-]+$/.test(p))return 'local-guide';
 if(/^\/providers\/[a-z0-9-]+\/[a-z]{2}$/.test(p))return 'provider-state';
 if(/^\/providers(?:\/[a-z0-9-]+)?$/.test(p))return 'provider';
 if(/^\/services\/[a-z0-9-]+$/.test(p))return 'service';
 if(/^\/compare(?:\/[a-z0-9-]+)?$/.test(p))return 'comparison';
 if(/^\/research\/[a-z0-9-]+$/.test(p)&&studies.has(p.split('/')[2]))return 'original-study';
 if(/^\/research(?:\/[a-z0-9-]+)?$/.test(p))return 'research';
 if(/^\/technology(?:\/[a-z0-9-]+)?$/.test(p))return 'technology';
 if(['/find','/explore'].includes(p))return 'availability';
 if(['/moving','/lower-bill','/disconnected'].includes(p))return 'intent';
 if(commercial.has(p.slice(1)))return 'commercial';
 if(tools.has(p.slice(1)))return 'tools';
 return 'other';
}
