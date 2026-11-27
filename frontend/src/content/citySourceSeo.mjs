/** City source-derived metadata and FAQs. Uses reported individual ZIP areas,
 * never converts those observations into household address availability.
 * Each page's summary is tied to its own dated local source record.
 */
const shorten=(value,limit)=>{
  const text=String(value||'').replace(/\s+/g,' ').trim();
  if(text.length<=limit)return text;
  const snippet=text.slice(0,limit+1);
  const last=snippet.lastIndexOf(' ');
  return (last>limit*.6?snippet.slice(0,last):text.slice(0,limit)).replace(/[\s,;:.!?-]+$/,'')+'…';
};
export function citySourceDescription(overview,content,fallback='') {
  const city=overview?.city;
  const state=overview?.state;
  const lead=content?.lead;
  if(!city||!state||!lead?.zip||!lead?.detail||!lead?.refs?.length)return fallback;
  const first=String(lead.detail).split(/(?<=[.!?])\s+/)[0] || '';
  const prefix=`Internet in ${city}, ${state}: ZIP ${lead.zip} research — `;
  const suffix=' Compare plans by address.';
  if(prefix.length>113)return fallback;
  return shorten(prefix+first,157-suffix.length)+suffix;
}
export function citySourceFaqs(overview,content) {
  if(!overview?.city||content?.research_status!=='SOURCE_BACKED'||!content?.lead?.refs?.length)return [];
  const city=overview.city;
  const primary=content.lead;
  return [{q:`What does the local internet research show in ${city}?`,
    a:`The dated ZIP ${primary.zip} source reports: ${primary.detail} These are network observations, not an address-qualified plan offer.`}];
}
