/** Verified provider-advertised partner price guide, refreshed 2026-11-23.
 * Plan sources, eligibility terms, and refresh timestamps stay in structured data.
 * Hero cards only need the strongest accurate starting price and a clean order CTA.
 * City and ZIP cards use the same guide; no commissions enter public prices.
 */
export const CURRENT_PARTNER_PRICE_GUIDE = {
  "viasat": {
    "programId": "viasat",
    "verifiedOn": "2026-12-13",
    "sourceUrl": "https://www.viasat.com/perspectives/satellite-internet/residential/plans-for-every-household/",
    "sourceKind": "provider_public_website",
    "terms": "Introductory price for the first 12 months for eligible new residential customers; $15/mo equipment lease extra; taxes, surcharges and possible activation fees apply. Standard professional installation advertised free. Confirm exact service address.",
    "states": [],
    "plans": [
      {
        "name": "Essentials",
        "technology": "satellite",
        "downloadMbps": null,
        "monthlyUsd": 39.99,
        "cardHeadline": "150 GB high-speed data",
        "priceNote": "12-month intro rate · $15/mo equipment lease extra",
        "terms": "Introductory price for the first 12 months for eligible new residential customers; $15/mo equipment lease extra; taxes, surcharges and possible activation fees apply. Standard professional installation advertised free. Confirm exact service address. Then $69.99/mo; 24-month agreement. Unlimited standard data after the high-speed allowance."
      },
      {
        "name": "Unleashed",
        "technology": "satellite",
        "downloadMbps": null,
        "monthlyUsd": 69.99,
        "cardHeadline": "Unlimited high-speed data",
        "priceNote": "12-month intro rate · $15/mo equipment lease extra",
        "terms": "Introductory price for the first 12 months for eligible new residential customers; $15/mo equipment lease extra; taxes, surcharges and possible activation fees apply. Standard professional installation advertised free. Confirm exact service address. Then $99.99/mo; no long-term agreement. Network prioritization applies during congestion."
      },
      {
        "name": "Unleashed Max",
        "technology": "satellite",
        "downloadMbps": null,
        "monthlyUsd": 109.99,
        "cardHeadline": "Priority unlimited high-speed data",
        "priceNote": "12-month intro rate · $15/mo equipment lease extra",
        "terms": "Introductory price for the first 12 months for eligible new residential customers; $15/mo equipment lease extra; taxes, surcharges and possible activation fees apply. Standard professional installation advertised free. Confirm exact service address. Then $179.99/mo; no long-term agreement. EasyCare included; network prioritization applies."
      }
    ]
  },
  "t-mobile-fiber": {
    "programId": "t-mobile-fiber",
    "verifiedOn": "2026-11-23",
    "sourceUrl": "https://www.t-mobile.com/home-internet/fiber/plans",
    "sourceKind": "provider_public_website",
    "terms": "Provider-published Fiber AutoPay pricing; 300 Mbps $35 special and higher speed tiers depend on eligible location.",
    "states": [],
    "plans": [
      {
        "name": "Fiber 300 Mbps",
        "downloadMbps": 300,
        "monthlyUsd": 35
      },
      {
        "name": "Fiber 1 Gig",
        "downloadMbps": 1000,
        "monthlyUsd": 55
      },
      {
        "name": "Fiber 2 Gig",
        "downloadMbps": 2000,
        "monthlyUsd": 70
      },
      {
        "name": "Fiber 5 Gig",
        "downloadMbps": 5000,
        "monthlyUsd": 90
      }
    ]
  },
  "frontier": {
    "programId": "frontier",
    "verifiedOn": "2026-11-23",
    "sourceUrl": "https://go.frontier.com/fiber/internet",
    "sourceKind": "provider_public_website",
    "terms": "Frontier advertised fiber price tiers; Auto Pay/Paperless rates in qualifying markets, higher-speed packages and offers depend on service address. Fiber 200 appears in provider FAQ and 2025 partner rate card.",
    "states": [],
    "plans": [
      {
        "name": "Fiber 200",
        "downloadMbps": 200,
        "monthlyUsd": 29.99
      },
      {
        "name": "Fiber 500",
        "downloadMbps": 500,
        "monthlyUsd": 44.99
      },
      {
        "name": "Fiber 1 Gig",
        "downloadMbps": 1000,
        "monthlyUsd": 64.99
      },
      {
        "name": "Fiber 2 Gig",
        "downloadMbps": 2000,
        "monthlyUsd": 79.99
      },
      {
        "name": "Fiber 5 Gig",
        "downloadMbps": 5000,
        "monthlyUsd": 104.99
      },
      {
        "name": "Fiber 7 Gig",
        "downloadMbps": 7000,
        "monthlyUsd": 124.99
      }
    ]
  },
  "kinetic": {
    "programId": "kinetic",
    "verifiedOn": "2026-11-23",
    "sourceUrl": "https://www.gokinetic.com/locations/oh",
    "sourceKind": "provider_public_website",
    "terms": "Published state-specific fiber rate cards, $5 monthly AutoPay credit reflected; address-specific plans can differ.",
    "states": [
      "AL",
      "AR",
      "FL",
      "GA",
      "IA",
      "KY",
      "MN",
      "MO",
      "MS",
      "NC",
      "NE",
      "NM",
      "NY",
      "OH",
      "OK",
      "PA",
      "SC",
      "TX"
    ],
    "plans": [
      {
        "name": "Fiber 100",
        "downloadMbps": 100,
        "monthlyUsd": 24.99
      },
      {
        "name": "Fiber 300",
        "downloadMbps": 300,
        "monthlyUsd": 39.99
      },
      {
        "name": "Fiber 1 Gig",
        "downloadMbps": 1000,
        "monthlyUsd": 59.99
      },
      {
        "name": "Fiber 2 Gig",
        "downloadMbps": 2000,
        "monthlyUsd": 79.99
      },
      {
        "name": "Fiber Max 2 Gig",
        "downloadMbps": 2000,
        "monthlyUsd": 89.99
      }
    ]
  },
  "att-fiber": {
    "programId": "att-fiber",
    "verifiedOn": "2026-11-23",
    "sourceUrl": "https://www.att.com/internet/fiber/",
    "sourceKind": "provider_public_website",
    "terms": "Provider-published new-customer promotional prices for 12 months with eligible discounts; taxes and fees additional.",
    "states": [],
    "plans": [
      {
        "name": "Internet 300",
        "downloadMbps": 300,
        "monthlyUsd": 35
      },
      {
        "name": "Internet 500",
        "downloadMbps": 500,
        "monthlyUsd": 50
      },
      {
        "name": "Internet 1 Gig",
        "downloadMbps": 1000,
        "monthlyUsd": 60
      },
      {
        "name": "Internet 2000",
        "downloadMbps": 2000,
        "monthlyUsd": 93,
        "marketSpecificPromotion": true,
        "marketScope": "Price varies by address",
        "verifiedOn": "2026-12-07",
        "sourceUrl": "https://www.att.com/internet/internet-service-plans/",
        "terms": "Advertised promotional example with eligible AutoPay; final price confirmed at service address."
      },
      {
        "name": "Internet 5000",
        "downloadMbps": 5000,
        "monthlyUsd": 100,
        "verifiedOn": "2026-12-07",
        "sourceUrl": "https://www.att.com/internet/fiber/",
        "terms": "Introductory offer for 12 months for qualifying new customers with eligible discounts; taxes and fees extra."
      }
    ]
  },
  "brightspeed": {
    "programId": "brightspeed",
    "verifiedOn": "2026-11-23",
    "sourceUrl": "https://www.brightspeed.com/internet/",
    "sourceKind": "provider_public_website_and_partner_approved_site_snapshot",
    "approvalSourceUrl": "https://github.com/independentsalesnmarketing/zipper/blob/internet4all-website/src/data/providers.json",
    "approvalArchive": "SIGNAL_R13_APPROVED_PRICING_MARKET_ENGINE_2026-10-30.zip",
    "terms": "Fiber 500/1 Gig/2 Gig from the Oct. 26 Internet4All partner-approved offer catalog; Fiber 200 from current Brightspeed public advertising. Advertised market offers are subject to eligible location and pricing options.",
    "states": [],
    "plans": [
      {
        "name": "Fiber 200",
        "downloadMbps": 200,
        "monthlyUsd": 29.99,
        "marketSpecificPromotion": true,
        "marketScope": "Select qualifying markets only; confirm eligibility and promotional conditions for the service address",
        "sourceUrl": "https://internet.brightspeed.com/"
      },
      {
        "name": "Fiber 500",
        "downloadMbps": 500,
        "monthlyUsd": 59.99
      },
      {
        "name": "Fiber 1 Gig",
        "downloadMbps": 1000,
        "monthlyUsd": 79.99
      },
      {
        "name": "Fiber 2 Gig",
        "downloadMbps": 2000,
        "monthlyUsd": 89.99
      },
      {
        "name": "Fiber 5 Gig",
        "downloadMbps": 5000,
        "monthlyUsd": 89.99,
        "marketSpecificPromotion": true,
        "marketScope": "Select address offer",
        "verifiedOn": "2026-12-07",
        "sourceUrl": "https://www.brightspeed.com/internet/",
        "terms": "Illustrative select-market price; confirm current plan price at address."
      },
      {
        "name": "Fiber 8 Gig",
        "downloadMbps": 8000,
        "monthlyUsd": 119.99,
        "verifiedOn": "2026-12-07",
        "sourceUrl": "https://www.brightspeed.com/internet/",
        "terms": "Advertised rate with qualifying AutoPay; address confirmation required."
      }
    ],
    "marketPromotionReferences": [
      {
        "name": "Fiber 1 Gig",
        "downloadMbps": 1000,
        "monthlyUsd": 49.99,
        "sourceUrl": "https://www.brightspeed.com/internet/?gad=1",
        "scope": "select qualifying markets, public promo"
      },
      {
        "name": "Fiber 2 Gig",
        "downloadMbps": 2000,
        "monthlyUsd": 59.99,
        "sourceUrl": "https://www.brightspeed.com/internet/?gad=1",
        "scope": "select qualifying markets, public promo"
      },
      {
        "name": "Fiber 200",
        "downloadMbps": 200,
        "monthlyUsd": 29.99,
        "sourceUrl": "https://internet.brightspeed.com/",
        "scope": "select qualifying markets, public promo"
      },
      {
        "name": "Fiber limited-time special",
        "downloadMbps": null,
        "monthlyUsd": 19.99,
        "sourceUrl": "https://go.brightspeed.com/lp/deals",
        "scope": "legacy Nov. 23 pricing feed; speed not specified, exclude from tier pricing until resolved"
      }
    ]
  },
  "verizon-fios": {
    "programId": "verizon-fios",
    "verifiedOn": "2026-11-23",
    "sourceUrl": "https://www.verizon.com/home/internet/fios-fastest-internet/",
    "sourceKind": "provider_public_website",
    "terms": "Current Verizon Fios online price schedule with qualifying AutoPay; service-address and mobile bundle conditions may change displayed offers.",
    "states": [],
    "plans": [
      {
        "name": "Fios 300 Mbps",
        "downloadMbps": 300,
        "monthlyUsd": 30
      },
      {
        "name": "Fios 500 Mbps",
        "downloadMbps": 500,
        "monthlyUsd": 65
      },
      {
        "name": "Fios 1 Gig",
        "downloadMbps": 1000,
        "monthlyUsd": 80
      },
      {
        "name": "Fios 2 Gig",
        "downloadMbps": 2000,
        "monthlyUsd": 90
      },
      {
        "name": "Fios 5 Gig",
        "downloadMbps": 5000,
        "monthlyUsd": 100
      }
    ]
  },
  "spectrum": {
    "programId": "spectrum",
    "verifiedOn": "2026-11-23",
    "sourceUrl": "https://www.spectrum.com/internet/plans",
    "sourceKind": "provider_public_website",
    "terms": "Spectrum published Internet 100, 500, and 1 Gig online prices for eligible new customers, typically a first-year promotional rate.",
    "states": [],
    "plans": [
      {
        "name": "Internet Advantage 100",
        "downloadMbps": 100,
        "monthlyUsd": 30
      },
      {
        "name": "Internet Premier 500",
        "downloadMbps": 500,
        "monthlyUsd": 40
      },
      {
        "name": "Internet Gig",
        "downloadMbps": 1000,
        "monthlyUsd": 60
      },
      {
        "name": "Internet 2 Gig",
        "downloadMbps": 2000,
        "monthlyUsd": 80,
        "verifiedOn": "2026-12-07",
        "sourceUrl": "https://www.spectrum.com/internet/plans/internet-gig/2-gig",
        "terms": "Advertised introductory price for one year for eligible new customers; address qualification required."
      }
    ]
  },
  "optimum": {
    "programId": "optimum",
    "verifiedOn": "2026-11-23",
    "sourceUrl": "https://www.optimum.com/internet",
    "sourceKind": "provider_public_website",
    "terms": "Optimum published standard promotional fiber-powered prices including applicable Auto Pay and paperless billing; local online offer versions can vary.",
    "states": [],
    "plans": [
      {
        "name": "Fiber 300",
        "downloadMbps": 300,
        "monthlyUsd": 35
      },
      {
        "name": "Fiber 500",
        "downloadMbps": 500,
        "monthlyUsd": 45
      },
      {
        "name": "Fiber 1 Gig",
        "downloadMbps": 1000,
        "monthlyUsd": 55
      },
      {
        "name": "Fiber 2 Gig",
        "downloadMbps": 2000,
        "monthlyUsd": 65,
        "marketSpecificPromotion": true,
        "marketScope": "Select address offer",
        "verifiedOn": "2026-12-07",
        "sourceUrl": "https://www.optimum.com/internet/fiber",
        "terms": "Select-market introductory price; verify eligible offer at address."
      },
      {
        "name": "Fiber 8 Gig",
        "downloadMbps": 8000,
        "monthlyUsd": 90,
        "verifiedOn": "2026-12-07",
        "sourceUrl": "https://www.optimum.com/internet/fiber",
        "terms": "Advertised price under eligible fiber rate offer; address qualification required."
      }
    ]
  },
  "xfinity": {
    "programId": "xfinity",
    "verifiedOn": "2026-11-23",
    "sourceUrl": "https://www.xfinity.com/learn/internet-service",
    "sourceKind": "provider_public_website",
    "terms": "Provider-advertised 5-year Internet promotional pricing; eligible AutoPay and paperless terms.",
    "states": [],
    "plans": [
      {
        "name": "300 Mbps",
        "downloadMbps": 300,
        "monthlyUsd": 45
      },
      {
        "name": "500 Mbps",
        "downloadMbps": 500,
        "monthlyUsd": 50
      },
      {
        "name": "1 Gig",
        "downloadMbps": 1000,
        "monthlyUsd": 60
      },
      {
        "name": "1.2 Gig",
        "downloadMbps": 1200,
        "monthlyUsd": 85,
        "marketSpecificPromotion": true,
        "marketScope": "Select address offer",
        "verifiedOn": "2026-12-07",
        "sourceUrl": "https://www.xfinity.com/learn/internet-service",
        "terms": "Select-market 1.2 Gig published price example; verify the local offer in checkout."
      },
      {
        "name": "Gigabit x2 (2 Gig)",
        "downloadMbps": 2000,
        "monthlyUsd": 90,
        "marketSpecificPromotion": true,
        "marketScope": "Illustrative address-specific price",
        "verifiedOn": "2026-12-07",
        "sourceUrl": "https://www.xfinity.com/gaming",
        "terms": "Approximate price example, not a national Xfinity rate. Verify available service and final price with customer before order."
      }
    ]
  },
  "att-internet-air": {
    "programId": "att-internet-air",
    "verifiedOn": "2026-11-23",
    "sourceUrl": "https://www.att.com/internet/internet-air/",
    "sourceKind": "provider_public_website",
    "terms": "Provider-published Internet Air starting rate for eligible customers and service locations.",
    "states": [],
    "plans": [
      {
        "name": "AT&T Internet Air",
        "downloadMbps": null,
        "monthlyUsd": 55
      }
    ]
  },
  "starlink": {
    "programId": "starlink",
    "verifiedOn": "2026-11-23",
    "sourceUrl": "https://starlink.com/us/service-plans",
    "sourceKind": "provider_public_website",
    "terms": "Provider-published U.S. residential service plan prices; selected tiers differ by service area, hardware terms separate.",
    "states": [],
    "plans": [
      {
        "name": "Residential 100 Mbps",
        "downloadMbps": 100,
        "monthlyUsd": 55
      },
      {
        "name": "Residential 200 Mbps",
        "downloadMbps": 200,
        "monthlyUsd": 85
      },
      {
        "name": "Residential Max",
        "downloadMbps": null,
        "monthlyUsd": 130
      }
    ]
  },
  "t-mobile-home-internet": {
    "programId": "t-mobile-home-internet",
    "verifiedOn": "2026-11-23",
    "sourceUrl": "https://www.t-mobile.com/home-internet/plans",
    "sourceKind": "provider_public_website",
    "terms": "Provider-published standalone monthly prices with AutoPay; eligible voice-plan customers may receive further discounts.",
    "states": [],
    "plans": [
      {
        "name": "Rely Home Internet",
        "downloadMbps": null,
        "monthlyUsd": 50
      },
      {
        "name": "Amplified Home Internet",
        "downloadMbps": null,
        "monthlyUsd": 60
      },
      {
        "name": "All-In Home Internet",
        "downloadMbps": null,
        "monthlyUsd": 70
      }
    ]
  },
  "verizon-5g-home": {
    "programId": "verizon-5g-home",
    "verifiedOn": "2026-11-23",
    "sourceUrl": "https://www.verizon.com/home/internet/5g/",
    "sourceKind": "provider_public_website",
    "terms": "Advertised discounted monthly prices with eligible Verizon mobile plan and Auto Pay.",
    "states": [],
    "plans": [
      {
        "name": "5G Home with Mobile + AutoPay",
        "downloadMbps": null,
        "monthlyUsd": 35
      },
      {
        "name": "5G Home Plus with Mobile + AutoPay",
        "downloadMbps": null,
        "monthlyUsd": 45
      },
      {
        "name": "5G Home Ultimate with Mobile + AutoPay",
        "downloadMbps": null,
        "monthlyUsd": 60
      }
    ]
  }
};

/** Copper prices are separate from the fiber guide; do not inherit fiber incentives. */
export const DSL_PARTNER_PRICE_GUIDE = {
  kinetic: { programId:'kinetic', verifiedOn:'2026-11-25',
    sourceUrl:'https://www.gokinetic.com/residential/offer-conditions',
    sourceKind:'provider_public_website_and_partner_price_matrix', states:[],
    terms:'12 months with AutoPay; equipment fees may apply.',
    plans:[{name:'Kinetic Internet',technology:'dsl',downloadMbps:null,monthlyUsd:44.99,cardHeadline:'Unlimited Data'}]},
  brightspeed: { programId:'brightspeed', verifiedOn:'2026-11-25',
    sourceUrl:'https://www.brightspeed.com/help/broadband-label/',
    sourceKind:'provider_broadband_facts', states:[],
    terms:'Published monthly DSL rate; installation charges may apply.',
    plans:[{name:'Brightspeed Internet',technology:'dsl',downloadMbps:null,monthlyUsd:65,cardHeadline:'Unlimited Data'}]},
  frontier: { programId:'frontier', verifiedOn:'2026-11-25',
    sourceUrl:'https://frontier.com/shop/internet/high-speed-internet-services',
    sourceKind:'provider_public_website', states:[],
    terms:'With AutoPay and paperless billing.',
    plans:[{name:'Frontier Internet',technology:'dsl',downloadMbps:null,monthlyUsd:64.99,cardHeadline:'Unlimited Data'}]}
};

function isCopper(technology) {
  return ['dsl','copper','dsl/copper'].includes(String(technology||'').toLowerCase().trim());
}

/** Single existing speed-headline slot; fiber/cable markup and formatters stay unchanged. */
export function getPartnerCardHeadline(programId, technology, existingSpeedHeadline) {
  return isCopper(technology) ? DSL_PARTNER_PRICE_GUIDE[programId]?.plans[0]?.cardHeadline ?? null : existingSpeedHeadline;
}

const KINETIC_STATE_SOURCES = new Set('AL AR FL GA IA KY MN MO MS NC NE NM NY OH OK PA SC TX'.split(' '));

/** Resolve the actual provider state price list for Kinetic rather than
 * reusing an Ohio page as the source for customers in other states.
 */
export function getPublishedPartnerGuide(programId, state = '', technology = '', {allowNationalExample=false} = {}) {
  const guide = isCopper(technology) ? DSL_PARTNER_PRICE_GUIDE[programId] : CURRENT_PARTNER_PRICE_GUIDE[programId];
  if (!guide || !guide.plans.length) return null;
  const normalizedState = String(state || '').toUpperCase();
  if (guide.states.length && !guide.states.includes(normalizedState) && !(allowNationalExample && !normalizedState && programId==='kinetic')) return null;
  if (!isCopper(technology) && programId === 'kinetic' && KINETIC_STATE_SOURCES.has(normalizedState)) {
    return { ...guide, sourceUrl: `https://www.gokinetic.com/locations/${normalizedState.toLowerCase()}` };
  }
  return guide;
}

export function getPartnerStartingPrice(programId, state = '', technology = '') {
  const guide = getPublishedPartnerGuide(programId, state, technology);
  if (!guide) return null;
  // Market-specific promotional examples may appear in the request selector,
  // but must not become a universal city/ZIP/provider starting-price headline.
  const standard = guide.plans.filter(p => !p.marketSpecificPromotion && Number.isFinite(p.monthlyUsd) && p.monthlyUsd > 0);
  if (!standard.length) return null;
  const plan = standard.reduce((best,p) => p.monthlyUsd < best.monthlyUsd ? p : best);
  return { amount:plan.monthlyUsd, planName:plan.name, sourceUrl:guide.sourceUrl, verifiedOn:guide.verifiedOn,
    terms:guide.terms, scope:guide.states.length ? guide.states.join(', ') : 'select markets',
    historical:false, sourceKind:guide.sourceKind, label:'Published starting price' };
}

/** Provider-wide published residential speed ceilings, independent of prices.
 * Keep rate examples in CURRENT_PARTNER_PRICE_GUIDE unchanged; these ceilings
 * only adjust the existing up-to-speed headline, never checkout selection.
 * Source verification: 2026-12-07. Review when providers change service tiers.
 * T-Mobile Fiber: https://www.t-mobile.com/home-internet/fiber/availability
 * AT&T Fiber: https://www.att.com/internet/fiber/
 * Brightspeed: https://www.brightspeed.com/internet/
 * Spectrum: https://www.spectrum.com/internet/plans/internet-gig/2-gig
 * Optimum: https://www.optimum.com/internet/fiber/
 * Xfinity: https://www.xfinity.com/learn
 * Frontier: https://go.frontier.com/fiber/internet
 * Kinetic: https://www.gokinetic.com/
 * Fios: https://www.verizon.com/support/residential/internet/getting-started/5-gig-connection-faqs/
 * Verizon 5G: https://www.verizon.com/support/important-plan-information/
 * T-Mobile Home: https://www.t-mobile.com/home-internet/plans
 * Starlink: https://starlink.com/us/support/article/886607c4-df3e-cdbd-4b3b-f998eda7ad98
 */
export const VERIFIED_PROVIDER_MAX_DOWNLOAD_MBPS = Object.freeze({
  't-mobile-fiber': 5000,
  'frontier': 7000,
  'kinetic': 2000,
  'att-fiber': 5000,
  'brightspeed': 8000,
  'verizon-fios': 5000,
  'spectrum': 2000,
  'optimum': 8000,
  'xfinity': 2000,
  't-mobile-home-internet': 498,
  'starlink': 400,
  'verizon-5g-home': 1000,
});
export function getPartnerPublishedSpeedMbps(programId, state = '', technology = '') {
  const guide = getPublishedPartnerGuide(programId, state, technology);
  if (!guide) return null;
  // Never substitute a fiber ceiling for the provider's copper/DSL product.
  if (isCopper(technology)) {
    const wired = guide.plans.map(p => p.downloadMbps).filter(v => Number.isFinite(v) && v > 0);
    return wired.length ? Math.max(...wired) : null;
  }
  const documented = guide.plans.map(p => p.downloadMbps).filter(v => Number.isFinite(v) && v > 0);
  const verified = VERIFIED_PROVIDER_MAX_DOWNLOAD_MBPS[programId] || 0;
  // Wireless values represent the carrier-published upper typical-speed range;
  // no address-specific availability or guaranteed rate is implied.
  const maximum = Math.max(verified, ...documented, 0);
  return maximum > 0 ? maximum : null;
}
