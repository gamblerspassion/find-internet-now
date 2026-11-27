export const COMMERCIAL_LANDINGS = {
  "best-internet": {
    "title": "Best internet providers",
    "description": "Compare providers by the needs of your household.",
    "mode": "best",
    "tips": [
      "Compare the total monthly bill, download and upload speeds, and installation options.",
      "Fiber can suit heavy uploads; cable and fixed wireless can be practical alternatives.",
      "Check your address before choosing a provider."
    ]
  },
  "cheap-internet": {
    "title": "Cheap internet plans",
    "description": "Find lower-priced published plan examples.",
    "mode": "cheap",
    "tips": [
      "Compare the regular bill after promotional discounts expire.",
      "Check equipment, installation and payment requirements.",
      "Choose a speed that fits your household rather than paying for unused capacity."
    ]
  },
  "internet-deals": {
    "title": "Internet deals",
    "description": "Explore published offers and their conditions.",
    "mode": "deals",
    "tips": [
      "Check whether a discount requires automatic payments or another service.",
      "Compare the full cost over the first year.",
      "Confirm offer eligibility at your address."
    ]
  },
  "fastest-internet": {
    "title": "Fastest internet plans",
    "description": "Compare advertised download speed tiers.",
    "mode": "fast",
    "tips": [
      "Compare upload speeds as well as downloads.",
      "Check whether your router and devices support the advertised tier.",
      "Advertised speeds are not measured performance."
    ]
  },
  "gigabit-internet": {
    "title": "Gigabit internet plans",
    "description": "Explore plans with advertised speeds of at least 1,000 Mbps.",
    "mode": "gig",
    "tips": [
      "Gigabit plans can support many simultaneous high-bandwidth activities.",
      "Check wired equipment and Wi-Fi capabilities.",
      "Compare upload speed and monthly cost before upgrading."
    ]
  },
  "rural-internet": {
    "title": "Rural internet options",
    "description": "Compare fixed wireless and satellite options alongside local wired networks.",
    "mode": "rural",
    "tips": [
      "Check local fiber and cable first; rural coverage varies substantially.",
      "Fixed wireless performance depends on signal and capacity.",
      "Satellite requires suitable installation conditions and clear sky access."
    ]
  },
  "internet-for-gaming": {
    "title": "Internet for gaming",
    "description": "Find a connection suited to online gaming.",
    "mode": "gaming",
    "tips": [
      "Latency and stability matter more than headline download speed for most games.",
      "Use Ethernet where possible and consider household congestion.",
      "Compare upload capacity if you stream gameplay."
    ]
  },
  "internet-for-remote-work": {
    "title": "Internet for working from home",
    "description": "Compare connections for video calls and file transfers.",
    "mode": "work",
    "tips": [
      "Consider upload capacity for calls and cloud backups.",
      "Check reliability and backup connectivity for critical work.",
      "Compare equipment and installation requirements."
    ]
  },
  "fiber-internet": {
    "title": "Fiber internet providers",
    "description": "Compare published fiber plans and check which fiber networks reach your home.",
    "mode": "fiber",
    "tips": [
      "Compare upload and download speeds, especially for video calls and large files.",
      "Check whether fiber reaches your home, rather than just the neighborhood.",
      "Review installation and equipment terms."
    ]
  },
  "5g-home-internet": {
    "title": "5G home internet providers",
    "description": "Compare wireless home internet options and check service at your address.",
    "mode": "wireless",
    "tips": [
      "Check signal and available network capacity at your address.",
      "Compare equipment, data policies and expected speeds.",
      "Confirm whether the available service uses 5G or another wireless technology."
    ]
  },
  "no-contract-internet": {
    "title": "No-contract internet",
    "description": "Find internet options without a long-term commitment and compare cancellation terms.",
    "mode": "contract",
    "tips": [
      "Ask whether a plan has a minimum service term or early termination fee.",
      "Check whether a price guarantee requires a separate commitment.",
      "Review equipment return, installation charges and final billing before switching."
    ]
  },
  "internet-mobile-bundles": {
    "title": "Internet and mobile bundles",
    "description": "Compare the total cost of home internet and mobile service.",
    "mode": "bundle",
    "tips": [
      "Compare the combined monthly bill with buying both services separately.",
      "Ask which mobile lines and internet tiers qualify for a discount.",
      "Check device payments, activation fees and what happens if you cancel one service."
    ]
  }
};
export const COMMERCIAL_PATHS = Object.keys(COMMERCIAL_LANDINGS).map(k=>`/${k}`);
