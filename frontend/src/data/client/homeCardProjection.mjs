/** Only fields rendered by Home's provider cards and research teasers.
 * Keep full profiles/articles available through their existing destination loaders.
 * Selection order and logo fallback inputs are unchanged.
 */
const providerFields=['id','name','technologies','logoUrl','logo_url','website','domain','brandColor'];
const articleFields=['slug','title','category','dek'];
const pick=(source,fields)=>Object.fromEntries(fields.filter(k=>Object.prototype.hasOwnProperty.call(source,k)).map(k=>[k,source[k]]));
export function projectHomeCards(providers,articles){
 return {providers:providers.slice(0,9).map(p=>pick(p,providerFields)),articles:articles.map(a=>pick(a,articleFields))};
}
