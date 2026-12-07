import {landingFamily, safeLandingFamily} from "./landingFamily.mjs";
/** First-party event contract: ZIP, provider, and conversion path; never customer PII. */
const ALLOWED = new Set(["session_started", "location_search", "results_viewed", "provider_selected", "map_provider_selected", "price_examples_opened", "offer_selected", "provider_plan_selected", "comparison_request_opened", "provider_checkout_handoff", "city_offer_filter", "request_opened", "request_received", "request_failed"]);
const SAFE_FIELDS = ["zip", "state", "providerId", "programId", "planId", "category", "page", "intent", "destination", "compareA", "compareB", "entryPoint", "mapAssisted", "device", "receipt"];
const KEY = "fin_checkout_attribution_v1";
const SESSION_KEY = "fin_shop_session_v1";
const START_KEY = "fin_shop_session_started_v1";
const sessionFallback = new WeakMap();
const startFallback = new WeakMap();

/** First-touch referrer name only: never keep referral path, query or raw URL. */
export function referralSourceLabel({referrer='',utmSource='',utmMedium='',gclid=false}={}) {
  const source=String(utmSource||'').trim().toLowerCase().replace(/[^a-z0-9_. -]/g,'').slice(0,55);
  const known={google:'Google',bing:'Bing',chatgpt:'ChatGPT',openai:'ChatGPT',perplexity:'Perplexity',facebook:'Facebook',instagram:'Instagram',reddit:'Reddit',youtube:'YouTube',duckduckgo:'DuckDuckGo',yahoo:'Yahoo',email:'Email',newsletter:'Email',direct:'Direct',claude:'Claude',gemini:'Gemini'};
  if(source)return (known[source]||'Campaign: '+source)+' (campaign tag)';
  let host='';
  try {const u=new URL(String(referrer||''));if(['http:','https:'].includes(u.protocol))host=u.hostname.toLowerCase().replace(/\\.$/,'');}catch{}
  if(host==='findinternetnow.com'||host==='www.findinternetnow.com')host='';
  if(host) {
    const site=host==='chatgpt.com'||host.endsWith('.chatgpt.com')||host==='chat.openai.com'?'ChatGPT':
      host==='perplexity.ai'||host.endsWith('.perplexity.ai')?'Perplexity':
      /^([a-z0-9-]+\\.)*google\\.[a-z.]+$/.test(host)?'Google':
      host==='bing.com'||host.endsWith('.bing.com')?'Bing':
      host==='yahoo.com'||host.endsWith('.yahoo.com')?'Yahoo':
      host==='duckduckgo.com'||host.endsWith('.duckduckgo.com')?'DuckDuckGo':
      host==='facebook.com'||host.endsWith('.facebook.com')?'Facebook':
      host==='instagram.com'||host.endsWith('.instagram.com')?'Instagram':
      host==='youtube.com'||host.endsWith('.youtube.com')?'YouTube':
      host==='reddit.com'||host.endsWith('.reddit.com')?'Reddit':
      host==='claude.ai'||host.endsWith('.claude.ai')?'Claude':
      host==='gemini.google.com'?'Gemini':host.replace(/[^a-z0-9.-]/g,'').slice(0,70);
    return site+' (referring website)';
  }
  if(gclid)return 'Google Ads (click identifier)';
  return 'Direct / unknown (no referring website)';
}


/** First-party, anonymous session category and landing page family; no address or referrer URL. */
export function currentShopSession() {
  if (typeof window === "undefined") return { sessionId:"", trafficSource:"unknown", landingFamily:"other",referralSource:"Unknown (not recorded)" };
  try {
    const saved = JSON.parse(window.sessionStorage?.getItem(SESSION_KEY) || "null");
    if (saved && /^[a-f0-9-]{16,36}$/i.test(saved.sessionId) &&
      ["organic","paid","referral","direct","unknown"].includes(saved.trafficSource) &&
      typeof saved.landingFamily === "string") return {sessionId:saved.sessionId,trafficSource:saved.trafficSource,landingFamily:safeLandingFamily(saved.landingFamily),referralSource:typeof saved.referralSource==='string'?saved.referralSource.slice(0,100):'Unknown (not recorded)'};
  } catch {}
  if (sessionFallback.has(window)) return sessionFallback.get(window);
  let medium = "", refHost = "", utmSource = "", gclid = false;
  try {
    const params=new URLSearchParams(window.location?.search || "");
    medium=params.get("utm_medium")?.toLowerCase() || "";
    utmSource=params.get("utm_source") || "";
    gclid=params.has("gclid");
  } catch {}
  try { refHost = new URL(window.document?.referrer || "").hostname.toLowerCase(); } catch {}
  const referralSource=referralSourceLabel({referrer:window.document?.referrer||'',utmSource,utmMedium:medium,gclid});
  const organicHost = /(^|\.)(google\.[a-z.]+|bing\.com|yahoo\.com|duckduckgo\.com|brave\.com)$/.test(refHost);
  let trafficSource = ["cpc","ppc","paid","paidsearch","paid_social","display"].includes(medium) ? "paid" :
    medium === "organic" || organicHost ? "organic" :
    refHost ? "referral" : "direct";
  const generated = typeof window.crypto?.randomUUID === "function" ? window.crypto.randomUUID() : "";
  const session = { sessionId: generated, trafficSource, landingFamily:landingFamily(window.location?.pathname || ""), referralSource };
  sessionFallback.set(window, session);
  try { window.sessionStorage?.setItem(SESSION_KEY, JSON.stringify(session)); } catch {}
  return session;
}
/** One bounded session-start event, even if a visitor never enters a shopping funnel.
 * Collector installation/consent remains the host site's responsibility. */
export function recordShopSessionStart() {
  if (typeof window === "undefined") return false;
  const session = currentShopSession();
  if (!session.sessionId) return false;
  try { if (window.sessionStorage?.getItem(START_KEY) === session.sessionId) return false; } catch {}
  if (startFallback.get(window) === session.sessionId) return false;
  startFallback.set(window,session.sessionId);
  try { window.sessionStorage?.setItem(START_KEY,session.sessionId); } catch {}
  return shopEvent("session_started");
}
const read = () => { try { return JSON.parse(window.sessionStorage?.getItem(KEY) || "null") || {}; } catch { return {}; } };
const write = obj => { try { window.sessionStorage?.setItem(KEY, JSON.stringify(obj)); } catch {} };
function deviceType() {
  try { return typeof window.matchMedia === "function" ? (window.matchMedia("(max-width: 639px)").matches ? "mobile" : "desktop") : "unknown"; } catch { return "unknown"; }
}
/** Safe attribution for the existing order request, without contact details. */
export function currentShopAttribution(zip = "") {
  if (typeof window === "undefined") return { entryPoint:"direct", mapAssisted:"no", device:"unknown" };
  const context = read();
  const sameZip = Boolean(zip && zip === context.zip);
  const comparison = context.entryPoint === "comparison-page" && !context.zip && context.compareA && context.compareB;
  return {
    entryPoint: sameZip || comparison ? (context.entryPoint || "direct") : "direct",
    mapAssisted: sameZip && context.mapAssisted === "yes" ? "yes" : "no",
    device: deviceType(),
    ...(comparison ? { compareA:context.compareA, compareB:context.compareB } : {}),
  };
}
/** A submitted request can be attributed to the map, a card, or a ZIP candidate. */
export function shopEvent(event, fields = {}) {
  if (!ALLOWED.has(event)) return false;
  const payload = { event: "fin_shop", step: event };
  for (const key of SAFE_FIELDS) {
    const v = fields[key];
    if (typeof v === "string" && v.length < 110) payload[key] = v;
  }
  if (typeof window === "undefined") return payload;
  const session = currentShopSession();
  payload.sessionId = session.sessionId;
  payload.trafficSource = session.trafficSource;
  payload.landingFamily = session.landingFamily;
  const previous = read();
  const sameZip = Boolean(payload.zip && previous.zip === payload.zip);
  const comparisonFunnel = previous.entryPoint === "comparison-page" && !previous.zip;
  let context = sameZip || (comparisonFunnel && event === "request_received") ? previous : { zip: payload.zip || "", mapAssisted: "no", entryPoint: "" };
  if (event === "comparison_request_opened") {
    context = { zip:payload.zip||"", mapAssisted:"no", entryPoint:"comparison-page", compareA:payload.compareA||"", compareB:payload.compareB||"" };
  }
  if (event === "map_provider_selected") context = { ...context, mapAssisted: "yes" };
  if (event === "request_opened" || event === "provider_checkout_handoff") {
    context = { ...context, entryPoint: payload.page || "unknown", providerId: payload.providerId || "" };
  }
  if (event === "map_provider_selected" || event === "request_opened" || event === "provider_checkout_handoff" || event === "comparison_request_opened") write(context);
  if (event === "request_received" || event === "request_failed") {
    payload.entryPoint = context.entryPoint || "direct";
    payload.mapAssisted = context.mapAssisted || "no";
    payload.device = deviceType();
    if (context.entryPoint === "comparison-page" && context.compareA && context.compareB) {
      payload.compareA = context.compareA;
      payload.compareB = context.compareB;
    }
    if (event === "request_received") write({ zip:payload.zip || "", mapAssisted:"no", entryPoint:"" });
  }
  if (Array.isArray(window.dataLayer)) window.dataLayer.push(payload);
  try { window.dispatchEvent(new CustomEvent("fin:shop", {detail:payload})); } catch {}
  // A tag manager or first-party collector must subscribe to receive these events.
  return payload;
}
