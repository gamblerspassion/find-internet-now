/** Editorial, non-statistical technology guidance. No market figures here — those come from data. */
export const TECH_GUIDES = {
  fiber: {
    slug: "fiber", tech: "fiber", name: "Fiber internet",
    oneLiner: "Light over glass strands, usually with matching upload and download capacity.",
    how: "Fiber-optic lines carry data as pulses of light from the provider's network to a terminal inside the home.",
    strengths: ["Symmetrical upload on most plans", "Low, consistent latency", "Highest advertised speed tiers"],
    watch: ["Footprints can stop street by street", "Installation may require a new line to the home"],
    bestFor: "Remote work, creators, large households and gaming.",
  },
  cable: {
    slug: "cable", tech: "cable", name: "Cable internet",
    oneLiner: "Delivered over the coaxial network originally built for cable TV.",
    how: "Cable modems use DOCSIS standards over coaxial lines that are shared by homes in the same node.",
    strengths: ["Widely available in towns and cities", "High download tiers", "Fast self-install in many homes"],
    watch: ["Upload is usually far lower than download", "Neighborhood congestion at peak times"],
    bestFor: "Streaming-heavy households where upload needs are modest.",
  },
  fixed_wireless: {
    slug: "fixed-wireless", tech: "fixed_wireless", name: "Fixed wireless & 5G home internet",
    oneLiner: "A receiver at the home connects to a nearby tower over the air.",
    how: "Fixed wireless uses licensed or unlicensed spectrum, including 5G and LTE networks, between a tower and a home gateway.",
    strengths: ["No line to the home", "Often quick to set up", "Useful second option where one wired network dominates"],
    watch: ["Speeds vary with signal, building and tower load", "Coverage can differ from one side of a street to another"],
    bestFor: "Households wanting an alternative to a single wired provider.",
  },
  dsl: {
    slug: "dsl", tech: "dsl", name: "DSL internet",
    oneLiner: "Data over existing copper telephone lines.",
    how: "DSL speeds depend heavily on the distance between the home and the provider's equipment.",
    strengths: ["Uses existing phone lines", "Available in some areas without cable or fiber"],
    watch: ["Speeds fall with distance", "Many providers are retiring copper networks"],
    bestFor: "Light browsing and email where faster wired options are not reported.",
  },
  satellite: {
    slug: "satellite", tech: "satellite", name: "Satellite internet",
    oneLiner: "A dish connects to satellites in orbit — available almost anywhere with a clear sky view.",
    how: "Low-earth-orbit and geostationary systems relay traffic between a home dish and ground stations.",
    strengths: ["Reaches remote locations", "Independent of local wired infrastructure"],
    watch: ["Weather and obstructions affect service", "Latency is higher on geostationary systems", "Equipment costs"],
    bestFor: "Rural homes without a reported wired network.",
  },
};

export const techFromSlug = (slug) => Object.values(TECH_GUIDES).find((g) => g.slug === slug) || null;

export const HOME_FAQS = [
  { q: "How does Find Internet Now know which providers serve my area?", a: "We start from reported network data — where providers report they can deliver service — summarized for every ZIP market. An address check is the only way to confirm service at a specific home." },
  { q: "Is reported coverage the same as availability at my address?", a: "No. A ZIP-level coverage percentage describes how many reported locations a network reaches. It does not mean every home in the ZIP can order service." },
  { q: "Why don't all providers show prices?", a: "A dated plan example may appear for research, but it is not a current address-qualified offer. Current prices and promotions require a provider address check." },
  { q: "What does a featured provider mean?", a: "Featured placement may highlight a partner option for an address check. Placement does not mean your home is eligible, or change the reported network data." },
  { q: "How current is this information?", a: "Provider-reported coverage information shows its reporting period where available. Current plan details and address availability must be confirmed separately." },
];

export const INFO_PAGES = {
  about: { title: "About Find Internet Now", body: [
    "Find Internet Now helps people compare internet providers reported in their area and request information about service at their address.",
    "Our nationwide listings use provider-reported network information and original geographic comparisons. A network appearing on the site does not mean service is confirmed at your home.",
    "Where a verified plan or ordering destination exists, it is shown separately from general network information."
  ] },
  "how-it-works": { title: "How It Works", body: [
    "1. Enter your street address, ZIP code or city to explore providers reported nearby. A street-address match is only a geographic lookup, not a provider qualification.",
    "2. Select a provider to compare connection types, local coverage information and available plans when verified.",
    "3. Choose Check my address to send an online service request. We will respond using the email address you provide.",
    "4. A service request is not an order. When a verified provider checkout is available, you can use that option to proceed online."
  ] },
  methodology: { title: "How We Compare Internet Providers", body: [
    "Our local comparisons begin with broadband network information reported by providers to the Federal Communications Commission. We group that information by ZIP area and use relevant geographic research to explain local differences.",
    "Speeds describe reported network capabilities, not speeds measured inside a home or a promise that a specific plan can be ordered. Nearby-area research is identified separately where exact local information is limited.",
    "We do not treat a provider's network appearance as a confirmed retail offer. Current plans, prices and promotions appear only when supported by a verified source.",
    "A provider may receive featured placement when an actual ordering opportunity is configured for the area. Featured placement does not change our reported network comparisons."
  ] },
  contact: { title: "Contact Find Internet Now", body: [
    "For help finding an internet option, search your ZIP code and select Check my address on the relevant provider page.",
    "You can submit your address and contact details through our online service-request form. Our team will use your submitted contact information to respond to your request."
  ] },
  privacy: { title: "Privacy Policy", body: [
    "We collect personal information to help customers explore, request, and establish internet services. This may include contact information, service addresses, and information needed for identity verification or account setup. Information may be shared with internet service providers and authorized service partners as necessary to process requests and coordinate services.",
    "When you use the address search, we may use the U.S. Census Geocoder to identify an approximate ZIP area. Service requests are transmitted to our service team through a delivery provider."
  ] },
  terms: { title: "Using Find Internet Now", body: [
    "Find Internet Now presents reported network information to help you compare internet service options. Your provider may not offer service at every address in a listed ZIP area.",
    "Reported speeds, geographic estimates and past network observations are informational and are not a guarantee of service quality, availability or price.",
    "Sending an online request is not a completed order. Any actual service purchase requires the provider's applicable terms and confirmation.",
    "This information is not a complete legal agreement. Formal site terms must be approved by the site operator before public launch."
  ] },
};
