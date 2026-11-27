/** Customer-facing content from source-backed per-ZIP editorial blueprints.
 * Do not import or paste old website copy; figures always live in the V1.2 evidence packet.
 */
const nameList = (values) => (values || []).filter(Boolean).slice(0, 2).join(" and ");
export function marketGuidance(blueprint, market) {
  const topics = blueprint?.buyer_guidance_topics || [];
  return topics.map((t) => {
    const names = nameList(t.provider_examples);
    switch (t.angle) {
      case "fiber_vs_cable": return {
        title: "Compare the reported fiber and cable networks",
        body: `${names || "Fiber and cable networks"} have direct reporting records in this ZIP market. Compare their technology and available plans, then confirm what each offers at your specific address.`
      };
      case "cable_and_alternatives": return {
        title: "Start with the locally reported cable network",
        body: `${names || "A cable provider"} reports a cable network here. Compare its offerings with any reported wireless or other alternatives before checking your address.`
      };
      case "fiber_and_alternatives": return {
        title: "Check the reported fiber option",
        body: `${names || "A fiber network"} appears in the local FCC reports. Compare its available speed tiers and other reported technologies; installation still depends on your address.`
      };
      case "fixed_wireless_alternatives": return {
        title: "Consider fixed wireless alongside wired options",
        body: `${names || "Fixed wireless"} has local network reporting. Wireless performance and eligibility depend on the specific address and service plan.`
      };
      case "high_speed_choices": return {
        title: "Compare gigabit-capable networks",
        body: `At least one network reports an advertised maximum of ${Number(t.reported_max_download_mbps || 0).toLocaleString()} Mbps in this ZIP-area data. This is a reported network ceiling, not a confirmed retail plan or speed at your address.`
      };
      case "available_speed_options": return {
        title: "Compare actual reported speed capabilities",
        body: `The highest reported network ceiling in the available speed observations is ${Number(t.reported_max_download_mbps || 0).toLocaleString()} Mbps. Check each provider's current plan and address eligibility separately.`
      };
      case "compare_wired_networks": return {
        title: "Compare independent wired networks",
        body: `${names || "Multiple wired networks"} have independent direct records in this ZIP market. Their reported footprints may overlap and do not establish two options at every home.`
      };
      case "location_lookup": return {
        title: "Use a location-specific availability check",
        body: "This market doesn't have a direct terrestrial network observation in the current ZIP evidence set. You can still search your address and explore nearby geographic context without treating it as verified service at your home."
      };
      default: return null;
    }
  }).filter(Boolean);
}
export function marketFAQs(blueprint, market) {
  const faq = (blueprint?.research_questions || []).filter((q) => q.question && q.answer).slice(0, 3)
    .map((q) => ({ q: q.question, a: q.answer }));
  return faq;
}
