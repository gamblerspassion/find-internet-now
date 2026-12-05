import { PROVIDER_LOGO_DOMAINS, PROVIDER_LOGO_LOCAL_OVERRIDES, PROVIDER_LOGO_BLOCKED_IDS, PROVIDER_LOGO_INVALID_LOCAL } from "./logoBrandCorrections.mjs";

/** Logo.dev is an optional visual enrichment, never an availability or partner signal.
 * Uses only the PUBLIC CDN key. The REST API secret must never ship to browsers.
 * Existing user-owned brand files have priority over remote images.
 */
// CRA replaces the environment expression at build time. Do not guard it
// with typeof process: browsers may not expose a Node process global.
const publicKey = String(process.env.REACT_APP_LOGO_DEV_PUBLISHABLE_KEY || "pk_eb3jzanIR3GIu5laNBPhxQ").trim();

// Manually recognized public brand domains. For unlisted regional providers,
// Logo.dev supports /name/{brand}; a broken/missing logo falls back to initials.
// These aliases are for logos ONLY, not provider identity, ranking or serviceability.
export const KNOWN_DOMAINS = Object.freeze({
  "at&t": "att.com", "at&t fiber": "att.com", "at&t internet air": "att.com", "att": "att.com",
  "spectrum": "spectrum.com", "charter communications": "spectrum.com",
  "xfinity": "xfinity.com", "comcast": "xfinity.com",
  "verizon": "verizon.com", "verizon fios": "verizon.com", "verizon 5g home internet": "verizon.com",
  "frontier": "frontier.com", "frontier fiber": "frontier.com", "brightspeed": "brightspeed.com",
  "optimum": "optimum.com", "altice usa": "optimum.com",
  "kinetic": "gokinetic.com", "windstream": "gokinetic.com",
  "metronet": "metronet.com", "metronet / t-mobile fiber": "t-mobile.com",
  "t-mobile fiber": "t-mobile.com", "t-mobile home internet": "t-mobile.com",
  "t-mobile": "t-mobile.com", "starlink": "starlink.com",
  "hughesnet": "hughesnet.com", "viasat": "viasat.com",
  "altafiber": "altafiber.com", "cox communications": "cox.com",
  "cox": "cox.com", "astound broadband": "astound.com",
  "astound": "astound.com", "google fiber": "fiber.google.com",
  "nextlink": "nextlinkinternet.com", "rise broadband": "risebroadband.com",
  "quantum fiber": "quantumfiber.com", "tpx communications": "tpx.com",
  "zayo group llc": "zayo.com", "zayo": "zayo.com",
  "tds telecom": "tdstelecom.com", "breezeline": "breezeline.com",
  "midco": "midco.com", "shentel": "shentel.com",
  "hotwire communications": "hotwirecommunications.com",
  "ziply fiber": "ziplyfiber.com", "sparklight": "sparklight.com",
  "mediacom xtream": "mediacomcable.com",
  "consolidated communications": "consolidated.com",
  "fidium": "fidiumfiber.com", "fidium fiber": "fidiumfiber.com",
  "wow internet cable & phone": "wowway.com", "wow": "wowway.com",
  "gigfire": "gigfire.com", "lightpath": "lightpathfiber.com",
  "cogent communication": "cogentco.com", "epb": "epb.com",
  "wisper isp llc": "wisperisp.com", "starry inc": "starry.com",
  "centurylink": "centurylink.com", "w a t c h tv": "watchcomm.net",
  "vtel wireless inc": "vtelwireless.com", "armstrongutilitiesinc": "armstrongonewire.com",
  "bertram communications": "gobertram.com", "point broadband fiber holding llc": "point-broadband.com",
  "clearwave": "clearwavefiber.com", "visionary broadband": "vcn.com",
});

const ID_DOMAINS = Object.freeze({
  att: "att.com", att_air: "att.com", spectrum: "spectrum.com",
  xfinity: "xfinity.com", verizon: "verizon.com", frontier: "frontier.com",
  brightspeed: "brightspeed.com", optimum: "optimum.com",
  kinetic: "gokinetic.com", metronet: "t-mobile.com",
  altafiber: "altafiber.com", tmobile: "t-mobile.com",
  "0006945950": "t-mobile.com", starlink: "starlink.com",
  hughesnet: "hughesnet.com", viasat: "viasat.com",
});

export const normalizeLogoBrand = name => String(name || "")
  .normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();

export function safeDomain(value) {
  if (!value || typeof value !== "string") return "";
  let s = value.trim();
  if (s.startsWith("http://") || s.startsWith("https://")) {
    try { s = new URL(s).hostname; } catch { return ""; }
  }
  s = s.toLowerCase().replace(/^www\./, "").replace(/\.$/, "");
  return /^[a-z0-9](?:[a-z0-9.-]{1,251}[a-z0-9])?\.[a-z]{2,24}$/.test(s) ? s : "";
}

export function logoDevEnabled(token = publicKey) {
  return /^pk_[A-Za-z0-9_-]{12,}$/.test(String(token || ""));
}

export function logoDevImage({ id = "", name = "", website = "", token = publicKey, allowName = true, size = 128 } = {}) {
  if (!logoDevEnabled(token)) return "";
  if (PROVIDER_LOGO_BLOCKED_IDS[String(id)]) return "";
  const n = String(name || "").trim();
  const normalized = normalizeLogoBrand(n);
  const domain = PROVIDER_LOGO_DOMAINS[String(id)] || ID_DOMAINS[id] || KNOWN_DOMAINS[normalized] || safeDomain(website);
  // Avoid fuzzy matches for unnamed operators, filler names and numeric FCC IDs.
  if (!domain && (!allowName || !n || n.length < 4 || /^(unknown|unnamed|provider|n\/?a|test|other)$/i.test(n) || /^\d+$/.test(n))) return "";
  const target = domain || `name/${encodeURIComponent(n)}`;
  const q = new URLSearchParams({ token: String(token), size: String(Math.min(256, Math.max(32, Number(size) || 128))), format: "webp", fallback: "404" });
  return `https://img.logo.dev/${target}?${q.toString()}`;
}

/** Local artwork is keyed by known consumer/service identity, not FCC name guesses. */
const LOCAL_BRAND_ART = Object.freeze({
  att:'att-fiber',att_air:'att-air','att-fiber':'att-fiber','att-internet-air':'att-air',
  spectrum:'spectrum',xfinity:'xfinity',frontier:'frontier',brightspeed:'brightspeed',kinetic:'kinetic',optimum:'optimum',
  metronet:'tmobile-fiber','t-mobile-fiber':'tmobile-fiber',tmobile:'tmobile-5g','0006945950':'tmobile-5g','t-mobile-home-internet':'tmobile-5g',
  starlink:'starlink',altafiber:'altafiber',verizon:'verizon','verizon-fios':'verizon','verizon-5g-home':'verizon',
  hughesnet:'hughesnet',viasat:'viasat',cox:'cox',astound:'astound','google-fiber':'google-fiber',fidium:'fidium',earthlink:'earthlink',mediacom:'mediacom',sparklight:'sparklight',wow:'wow',ziply:'ziply',
});
const SERVICE_ART = Object.freeze({'at&t internet air':'att-air','at&t fiber':'att-fiber','t-mobile home internet':'tmobile-5g','t-mobile fiber':'tmobile-fiber'});
/** Images are requested lazily when visible. Missing remote images fall through
 * to branded initials. The website never performs paid search API requests. */
export function providerLogoSources(profile = {}, fallbackName = "", token = publicKey) {
  const sources = [];
  const id = String(profile?.id || "");
  if (PROVIDER_LOGO_BLOCKED_IDS[id]) return [];
  const serviceArt = SERVICE_ART[normalizeLogoBrand(profile?.name || fallbackName)];
  if (serviceArt) sources.push(`/provider-logos/${serviceArt}-logo.webp`);
  const preferredLocal = PROVIDER_LOGO_LOCAL_OVERRIDES[id];
  if (preferredLocal && !sources.includes(preferredLocal)) sources.push(preferredLocal);
  const local = profile?.logoUrl || profile?.logo_url;
  if (typeof local === "string" && !PROVIDER_LOGO_INVALID_LOCAL.includes(local) &&
      (local.startsWith("/") || /^https:\/\//.test(local)) && !sources.includes(local)) {
    // A current consumer logo must take priority over a known outdated local brand image.
    if (id !== "metronet") sources.push(local);
  }
  const art = SERVICE_ART[normalizeLogoBrand(profile?.name || fallbackName)] || LOCAL_BRAND_ART[id];
  const bundled = art ? `/provider-logos/${art}-logo.webp` : "";
  if (bundled && !sources.includes(bundled)) sources.push(bundled);
  const remote = logoDevImage({ id, name: profile?.name || fallbackName, website: profile?.website || profile?.domain, token });
  if (remote && !sources.includes(remote)) sources.push(remote);
  return sources;
}
