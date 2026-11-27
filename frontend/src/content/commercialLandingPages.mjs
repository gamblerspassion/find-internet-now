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
  }
};
export const COMMERCIAL_PATHS = Object.keys(COMMERCIAL_LANDINGS).map(k=>`/${k}`);
