/** Editorial shopping guidance for the 14 explicitly mapped consumer brands.
 * Coverage numbers, plan prices and place names come from the current data loaders.
 * Do not add unverified promotions, carrier relationships or universal availability claims.
 */
export const PROVIDER_SHOPPING_CONTENT = {
  att: {
    lead: 'AT&T offers different home internet connections depending on the address. Start with fiber where it appears in the local network data, then compare Internet Air or other options if fiber is not a match.',
    angle: 'Compare AT&T Fiber and Internet Air separately',
    advice: [
      ['Start with the connection type','Fiber, legacy copper and fixed wireless are different services. Check the technology shown for your ZIP before comparing plans.'],
      ['Choose your speed tier','A 300–500 Mbps fiber plan may suit a smaller household; gigabit and faster tiers are worth comparing when many people share the connection.'],
      ['Review bundle and billing terms','AT&T examples can depend on AutoPay, paperless billing and wireless bundles. The final monthly price is determined during the order review.'],
    ],
    faq: [
      ['Is AT&T Fiber the same as AT&T Internet Air?','No. Fiber uses a wired fiber connection, while Internet Air uses a wireless connection. Both can appear under AT&T, but the available plans and speeds differ.'],
      ['How do I check whether AT&T Fiber reaches my home?','Enter the service address, choose AT&T Fiber if it is offered, and request the plan. Our team can review the request and other available providers.'],
      ['Can I compare AT&T with cable providers?','Yes. Search your ZIP to compare locally reported AT&T, cable and other networks before selecting a plan.'],
    ],
  },
  spectrum: {
    lead: 'Spectrum is a familiar cable-internet choice across many communities. Compare its advertised speed tiers, then see which other networks serve your ZIP before sending an order request.',
    angle: 'Cable internet, speed tiers and local competition',
    advice: [
      ['Compare the right speeds','Start with the midrange plan for everyday streaming and work, then weigh gigabit or multi-gig tiers if they appear for your area.'],
      ['Check equipment and introductory terms','A plan headline may reflect a temporary offer; confirm equipment, AutoPay and the price after any promotional period.'],
      ['Compare cable with fiber','Look at local fiber alternatives as well as Spectrum before choosing the best value for your household.'],
    ],
    faq: [
      ['Is Spectrum available throughout every listed ZIP?','Spectrum appears in FCC-reported markets, but individual streets may have different options. An order request lets the team follow up on your address.'],
      ['Does Spectrum offer gigabit internet?','Spectrum markets gigabit service in selected areas. Compare the listed speed tiers and choose a plan to explore for your home.'],
      ['Can I request Spectrum and compare other providers?','Yes. Choose a Spectrum example or search your ZIP to compare local alternatives first.'],
    ],
  },
  xfinity: {
    lead: 'Xfinity internet shoppers can compare several speed and price tiers against other cable, fiber and wireless options in the same ZIP. Start with the speed you need, not simply the largest advertised number.',
    angle: 'A broad range of speed tiers to compare',
    advice: [
      ['Match the tier to the household','Compare entry and mid-tier plans for everyday use, and faster tiers when several high-bandwidth activities happen together.'],
      ['Ask about mobile bundles','Published pricing can differ when mobile lines or other eligible services are bundled. Review the total cost, not only a highlighted headline.'],
      ['Check upload needs','If video calls, file uploads or creator work matter, compare the reported technology and upstream speeds alongside downloads.'],
    ],
    faq: [
      ['Does Xfinity use cable or fiber?','The network type varies by area. Many residential markets use cable infrastructure, while some reported networks include fiber.'],
      ['Are Xfinity advertised prices the same everywhere?','No. Promotions and prices vary by market, plan and eligibility. Select a listed plan to explore the latest offers for your address.'],
      ['What other companies can I compare with Xfinity?','Use the local comparison links on this page to explore overlapping reported networks and submit the option you prefer.'],
    ],
  },
  verizon: {
    lead: 'Verizon Fios fiber and Verizon home wireless are two different ways to connect. Review each technology separately, then compare your area against other networks before choosing a service request.',
    angle: 'Understand Fios versus wireless home internet',
    advice: [
      ['Separate Fios from 5G Home','Fios is a wired fiber service; 5G Home uses a wireless network. Different neighborhoods can have different Verizon options.'],
      ['Check expected connection use','For frequent uploads and many devices, compare wired and wireless choices based on the actual service offered at your address.'],
      ['Review bundle eligibility','Some Verizon promotions depend on mobile service or other requirements. Confirm applicable terms when the request is reviewed.'],
    ],
    faq: [
      ['Is Verizon Fios the same as Verizon 5G Home?','No. Fios uses fiber-optic cables, while 5G Home uses a wireless connection.'],
      ['Can I get Fios in a Verizon 5G Home area?','Not necessarily. A location may have one, both or neither. Use the address request to identify possible choices.'],
      ['Why do Verizon plans vary by area?','Fios and wireless service use different network footprints, and promotions may differ by market and eligibility.'],
    ],
  },
  frontier: {
    lead: 'Frontier offers fiber tiers in many markets and also has legacy connection types in some areas. Compare its entry-level fiber options with higher-speed tiers, then check local alternatives before requesting service.',
    angle: 'From everyday fiber to multi-gig tiers',
    advice: [
      ['Pick the right fiber tier','Entry or mid-tier fiber may be enough for typical households. Multi-gig can be worth comparing for unusually heavy simultaneous use.'],
      ['Distinguish fiber from legacy service','A Frontier network report does not mean that every listed address has the same fiber options. Check what is offered for your location.'],
      ['Look beyond headline price','Compare the monthly price alongside installation, equipment and any promotional rewards shown in the final offer.'],
    ],
    faq: [
      ['Does Frontier have fiber internet?','Yes, Frontier advertises fiber in selected markets; some reported locations have other access technologies.'],
      ['Can I request a multi-gig Frontier plan?','Yes. Choose a multi-gig plan as your preferred speed and send us your address. We can also help compare other tiers.'],
      ['How do I compare Frontier to cable?','Search the ZIP or use the overlapping-provider links to view locally reported alternatives.'],
    ],
  },
  brightspeed: {
    lead: 'Brightspeed has been expanding fiber service while retaining other access types in parts of its footprint. Look at the speed tier and connection type together before choosing an internet plan.',
    angle: 'Compare Brightspeed fiber with other connection types',
    advice: [
      ['Identify fiber versus copper','An address may be in a Brightspeed market without qualifying for the same fiber products as a nearby street.'],
      ['Compare the middle tier','For everyday use, compare available mid-tier speeds and prices with competing fiber and cable providers.'],
      ['Review the offer conditions','Brightspeed promotions can include AutoPay or online-offer savings. Compare the total monthly price when choosing.'],
    ],
    faq: [
      ['Is every Brightspeed address fiber-ready?','No. Brightspeed has different network types in different locations. The local connection type matters.'],
      ['Can I choose a Brightspeed speed before checking my address?','Yes. Pick a preferred advertised tier and submit the request; the exact product can be reviewed during follow-up.'],
      ['What should I compare Brightspeed against?','Compare other networks reported in your ZIP, especially fiber or cable plans at similar speeds.'],
    ],
  },
  optimum: {
    lead: 'Optimum shoppers can compare both the price and speed of the available internet tiers, with fiber or cable technology depending on the neighborhood. Review plan examples first, then narrow your choice by address.',
    angle: 'Compare Optimum fiber and cable value',
    advice: [
      ['Check the network type','Optimum reports different technologies across markets, so compare fiber and cable separately when that distinction matters.'],
      ['Consider the total bill','Promotional savings or mobile bundles can change the price; compare the qualifying conditions before requesting a plan.'],
      ['Choose by real household needs','Compare lower-cost everyday tiers against gigabit and multi-gig options if your devices or workload justify them.'],
    ],
    faq: [
      ['Does Optimum have fiber?','Optimum offers fiber in selected areas, but other neighborhoods may use cable technology.'],
      ['Can an Optimum mobile bundle lower the internet price?','Some Optimum offers include extra savings with mobile service. Explore the plans and ask about bundle options.'],
      ['Can I compare Optimum with Frontier or Spectrum?','Yes, where those networks overlap in the local data. Use the comparison links or ZIP search.'],
    ],
  },
  kinetic: {
    lead: 'Kinetic provides fiber in some communities and other wired connections in others. Its plan examples span everyday internet speeds through faster fiber service, so comparing the access type is a useful first step.',
    angle: 'Match Kinetic connection type to the plan',
    advice: [
      ['Ask whether the tier is fiber','Reported Kinetic markets can include both fiber and copper. Two plans with the same advertised download speed may differ in upload performance.'],
      ['Compare the published tier options','Review the available entry, midrange and faster plans rather than assuming the most expensive speed is required.'],
      ['Check AutoPay details','Some plan prices include AutoPay discounts or bundles. Check the offer details when choosing your plan.'],
    ],
    faq: [
      ['Does Kinetic offer fiber in every area?','No. The connection type varies by local network; compare the technology reported for your ZIP.'],
      ['Does a Kinetic 1 Gig example guarantee gigabit service?','No. It identifies an advertised plan tier. The service address determines which choices can be ordered.'],
      ['What if Kinetic is not right for my address?','Search your ZIP for other networks or submit a request so the team can explore alternatives.'],
    ],
  },
  metronet: {
    lead: 'Metronet markets are transitioning under T-Mobile Fiber branding. If you are looking for Metronet fiber, compare the T-Mobile Fiber tiers and see what is reported in your local ZIP.',
    angle: 'Find the Metronet / T-Mobile Fiber connection',
    advice: [
      ['Look for the current branding','Metronet and T-Mobile Fiber references may describe a related network footprint. Read the actual program name shown on the selected plan.'],
      ['Compare the fiber speeds','Review entry-level fiber against one-gig and two-gig options, using your household devices and needs to decide.'],
      ['Check current promotional terms','Offers may include AutoPay discounts or limited promotions; check the specific address-based terms before ordering.'],
    ],
    faq: [
      ['Is Metronet now T-Mobile Fiber?','T-Mobile Fiber is the new branding for former Metronet internet markets. Explore the plans listed above and enter your address to get started.'],
      ['Can I request a T-Mobile Fiber plan from this page?','Yes. Select a plan example, fill in the service address and submit the request.'],
      ['How does T-Mobile Fiber compare to wireless home internet?','Fiber is a wired service; T-Mobile Home Internet is wireless. They are separate products with different footprints.'],
    ],
  },
  tmobile: {
    lead: 'T-Mobile Home Internet is a wireless home connection, separate from T-Mobile Fiber. Use your address to explore wireless options and compare them with any wired fiber or cable choices in the same ZIP.',
    angle: 'Understand wireless home internet',
    advice: [
      ['Separate wireless from fiber','T-Mobile Home Internet and T-Mobile Fiber have different network types and service footprints.'],
      ['Consider household usage','Wireless performance can vary with local signal and network conditions. Compare against wired options for your particular use.'],
      ['Check mobile account offers','Some home internet offers may depend on a mobile plan or promotional eligibility; request the current terms.'],
    ],
    faq: [
      ['Is T-Mobile Home Internet fiber?','No. This brand represents wireless home internet rather than the separate T-Mobile Fiber product.'],
      ['Can I compare it with cable?','Yes. The ZIP search shows other reported providers so you can compare available connection types.'],
      ['Is there a fixed speed tier everywhere?','No. Wireless performance varies by coverage and service conditions, so review the plan offered for the address.'],
    ],
  },
  starlink: {
    lead: 'Starlink is a satellite internet alternative for places where wired service may be limited. Compare it with terrestrial networks first, then check the installation location and current service terms.',
    angle: 'Satellite internet as an alternative to local wired networks',
    advice: [
      ['Compare wired options first','If fast fiber or cable is reported nearby, compare their prices and performance before choosing satellite service.'],
      ['Consider installation location','Starlink needs a suitable location for its equipment and a clear view of the sky.'],
      ['Review equipment costs','Satellite service can involve equipment and other costs beyond the monthly subscription. Use the official provider check for current terms.'],
    ],
    faq: [
      ['Does Starlink need a cable connection?','No. Starlink connects through satellite equipment installed at the property.'],
      ['Is Starlink a useful option in rural areas?','It can be an alternative when wired choices are limited, subject to local service and equipment requirements.'],
      ['Can I compare Starlink with local fiber?','Yes. Search your ZIP to review terrestrial network options before deciding.'],
    ],
  },
  hughesnet: {
    lead: 'HughesNet is a satellite internet option worth comparing when local wired networks are limited. Review expected usage, equipment requirements and alternatives before committing to a plan.',
    angle: 'Satellite connection and household usage',
    advice: [
      ['Check wired and fixed-wireless alternatives','A locally reported cable, fiber or fixed-wireless option may better fit some households.'],
      ['Evaluate plan usage terms','Satellite plans can differ in data policies and traffic management. Read the current agreement before selecting a plan.'],
      ['Account for equipment','Installation and equipment requirements affect the total cost, not just the monthly subscription.'],
    ],
    faq: [
      ['Does HughesNet use satellite internet?','Yes. HughesNet is a satellite internet provider, not a wired cable or fiber network.'],
      ['What if fiber is available in my ZIP?','Compare the available wired plans as well as satellite options; ZIP-level coverage alone does not determine a specific address.'],
      ['What HughesNet plans can I compare?','Browse the HughesNet plans and starting prices listed above. Choose a plan you like, and we can help with next steps for your address.'],
    ],
  },
  viasat: {
    lead: 'Viasat is another satellite internet alternative for areas with limited terrestrial coverage. Compare the total cost and service characteristics with nearby wired or wireless choices.',
    angle: 'Compare satellite with nearby options',
    advice: [
      ['Compare latency-sensitive needs','Satellite connections can behave differently from wired services for real-time gaming and interactive applications.'],
      ['Check data and equipment conditions','Review current usage policies, equipment costs and installation requirements for the actual plan.'],
      ['See the local network picture','Use ZIP search to find reported cable, fiber or fixed-wireless alternatives before choosing.'],
    ],
    faq: [
      ['Is Viasat a fiber provider?','No. Viasat is a satellite internet provider.'],
      ['Does Viasat have the same performance as cable?','The connection types differ. Compare the current plan characteristics and alternatives for your home.'],
      ['Where can I compare Viasat prices?','Compare the Viasat plan prices shown above, choose a speed and budget, and request the option that works for you.'],
    ],
  },
  altafiber: {
    lead: 'altafiber is a regional provider with a fiber-focused network footprint. Compare the connection reported for your ZIP with nearby cable and other fiber options before choosing your next service.',
    angle: 'Regional fiber options and nearby competitors',
    advice: [
      ['Compare fiber where it is reported','Use the local network data to see which ZIPs show an altafiber footprint and how it compares with other providers.'],
      ['Consider upload use','Video calls and large file transfers can make upload performance an important part of the comparison.'],
      ['Review actual retail plans','Choose your preferred provider and tell us your address. We’ll help find plans that fit.'],
    ],
    faq: [
      ['Does altafiber have a national service area?','No. Its reported network is regional, so begin with your service ZIP.'],
      ['Is altafiber the only fiber option in its markets?','Not necessarily. The local comparison section shows other networks reported in overlapping areas.'],
      ['How much does altafiber internet cost?','Check the altafiber plan prices above and compare them with other providers near your ZIP. Offers may vary by address.'],
    ],
  },
};

export function providerShoppingContent(id, profileName = 'this provider') {
  return PROVIDER_SHOPPING_CONTENT[id] || {
    lead: `Explore ${profileName} coverage reports, connection types and alternatives in your ZIP, then request internet options for your service address.`,
    angle: 'Find the right connection for your address',
    advice: [
      ['Compare technology','Fiber, cable, wireless and satellite can serve different needs.'],
      ['Start with price and speed','Consider a plan that suits your household before moving to a faster tier.'],
      ['Review available local choices','Compare other providers reported nearby to find the best fit.'],
    ],
    faq: [
      [`Where does ${profileName} offer internet?`,`Browse the states and cities on this page, then check your address.`],
      [`How do I request ${profileName} service?`,'Choose a plan or request help comparing providers, then complete the contact form.'],
      [`Can I compare ${profileName} with other providers?`,'Yes. Search your ZIP to review other locally reported networks.'],
    ],
  };
}
