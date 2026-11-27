/** Inspect initial HTML markup, excluding inert or raw-text content. */
const decode=s=>s.replace(/&(?:amp|quot|apos|lt|gt|#x[0-9a-f]+|#\d+);/gi,m=>{const named={'&amp;':'&','&quot;':'"','&apos;':"'",'&lt;':'<','&gt;':'>'};if(named[m.toLowerCase()])return named[m.toLowerCase()];const n=m[2].toLowerCase()==='x'?parseInt(m.slice(3,-1),16):parseInt(m.slice(2,-1),10);return n>0&&n<=0x10ffff&&!(n>=0xd800&&n<=0xdfff)?String.fromCodePoint(n):m;});
const attr=(tag,name)=>{const re=/\s+([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;for(const m of tag.matchAll(re))if(m[1].toLowerCase()===name)return decode(m[2]??m[3]??m[4]??'');return null;};
const tags=html=>html.matchAll(/<[a-z][a-z0-9:-]*(?:\s+(?:[^<>"']|"[^"]*"|'[^']*')*)?\s*\/?>/gi);
const clean=html=>html.replace(/<!--[\s\S]*?-->/g,'').replace(/<(script|style|template|textarea|title)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'');
// Parse the React-produced, balanced initial HTML using a quote-aware token stream.
// Hidden nodes are excluded except explicit customer-expandable disclosure items.
// Native <details> is also valid: its content is available to users without hydration.
const voidTags=new Set('area base br col embed hr img input link meta param source track wbr'.split(' '));
const normalize=s=>decode(s).replace(/\s+/g,' ').trim();
const unconditionallyHiddenClass=tag=>{const c=attr(tag,'class')||'';return /(?:^|\s)hidden(?:\s|$)/.test(c)&&!/(?:^|\s)(?:sm|md|lg|xl|2xl):(?:block|inline|inline-block|flex|inline-flex|grid|table|contents)(?:\s|$)/.test(c);};
const hiddenTag=tag=>attr(tag,'inert')!==null||attr(tag,'aria-hidden')==='true'||/(?:^|;)\s*(?:display\s*:\s*none|visibility\s*:\s*hidden)\s*(?:!important)?\s*(?:;|$)/i.test(attr(tag,'style')||'')||unconditionallyHiddenClass(tag)||(attr(tag,'hidden')!==null&&attr(tag,'data-fin-disclosure-item')===null);
export function renderedContentInventory(body){
 const ids=new Set(),links=new Set(),texts=new Map();let h1=0,totalH1=0;const headings=[];let mainText="";
 const stack=[];
 const finish=node=>{const value=normalize(node.parts.join(' '));if(!node.blocked&&value){if(node.id){ids.add(node.id);texts.set(node.id,normalize((texts.get(node.id)||'')+' '+value));}if(node.href)links.add(node.href);if(node.name==='h1')h1++;if(/^h[1-6]$/.test(node.name))headings.push({level:Number(node.name[1]),text:value});if(node.name==='main')mainText=normalize(mainText+' '+value);}if(!node.blocked&&stack.length)stack.at(-1).parts.push(value);};
 // Strip raw text before parsing; quoted angle brackets cannot become new elements.
 const tokens=clean(body).matchAll(/<\/?[a-z][a-z0-9:-]*(?:[^<>"']|"[^"]*"|'[^']*')*>|[^<]+|</gi);
 for(const [token] of tokens){
  const m=token.match(/^<(\/?)([a-z][a-z0-9:-]*)\b/i);
  if(!m){if(stack.length&&!stack.at(-1).blocked)stack.at(-1).parts.push(token);continue;}
  const name=m[2].toLowerCase();
  if(m[1]){const index=stack.findLastIndex(n=>n.name===name);if(index<0)continue;while(stack.length>index)finish(stack.pop());continue;}
  if(name==='h1')totalH1++;
  const blocked=Boolean(stack.at(-1)?.blocked)||hiddenTag(token);
  const href=name==='a'?attr(token,'href'):null;
  const node={name,blocked,id:attr(token,'data-testid'),href:href&&!/^(?:javascript|data):/i.test(href)?href:null,parts:[]};
  if(voidTags.has(name)||/\/\s*>$/.test(token))continue;
  stack.push(node);
 }
 while(stack.length)finish(stack.pop());
 return {ids,links,h1,totalH1,headings,mainText,texts};
}
function matchesExpected(actual,expected){
 const a=normalize(actual).toLowerCase(),v=normalize(String(expected)).toLowerCase();
 if(/^\$[\d,.]+$/.test(v)){const n=Number(v.slice(1).replaceAll(',',''));return [...a.matchAll(/\$\s*([\d,]+(?:\.\d+)?)/g)].some(m=>Number(m[1].replaceAll(',',''))===n);}
 return a.includes(v);
}
export function assertRenderedContent(body,{ids=[],links=[],textById={}}={}){
 const actual=renderedContentInventory(body),missingIds=[...new Set(ids)].filter(x=>!actual.ids.has(x)),missingLinks=[...new Set(links)].filter(x=>!actual.links.has(x));
 const mismatched=Object.entries(textById).filter(([id,values])=>!values.every(v=>matchesExpected(actual.texts.get(id)||'',v))).map(([id])=>id);
 if(missingIds.length||missingLinks.length||mismatched.length)throw Error(`Missing initial HTML content: ${missingIds.length} elements, ${missingLinks.length} links, ${mismatched.length} text mismatches. ${[...missingIds,...missingLinks,...mismatched].slice(0,15).join(', ')}`);
 return {expectedElements:new Set(ids).size,expectedLinks:new Set(links).size};
}
/** Verify final assembled document, rather than the intermediate React head collector. */
export function assertCrawlerDocument(html,{canonical,noindex}){
 const head=html.match(/<head\b[^>]*>([\s\S]*?)<\/head\s*>/i)?.[1]||'';
 const markup=clean(head),meta=[],canon=[];
 for(const [tag] of tags(markup)){
  if(/^<meta(?:\s|>)/i.test(tag))meta.push({name:attr(tag,'name')?.toLowerCase(),content:attr(tag,'content')});
  if(/^<link(?:\s|>)/i.test(tag)&&attr(tag,'rel')?.toLowerCase()==='canonical')canon.push(attr(tag,'href'));
 }
 const titles=[...head.matchAll(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/gi)];
 const desc=meta.filter(x=>x.name==='description'),robots=meta.filter(x=>x.name==='robots');
 if(titles.length!==1||!titles[0][1].trim()||desc.length!==1||!desc[0].content?.trim())throw Error('Missing or duplicate title/description');
 if(canon.length!==1||canon[0]!==canonical)throw Error('Wrong or duplicate canonical');
 const directive=robots[0]?.content?.toLowerCase().split(',').map(s=>s.trim());
 if(robots.length!==1||!directive?.includes(noindex?'noindex':'index')||directive.includes(noindex?'index':'noindex')||(!noindex&&!directive.includes('follow'))||(!noindex&&directive.some(d=>['nofollow','none','nosnippet','max-snippet:0'].includes(d))))throw Error('Wrong or conflicting robots metadata');
 // Reject bot-specific restrictions that override the common public policy.
 if(!noindex&&meta.some(x=>x.name&&/^(?:googlebot|bingbot|slurp|oai-searchbot|perplexitybot|claude-searchbot)(?:-|$)/i.test(x.name)&&/\b(?:noindex|nofollow|nosnippet|none)\b/i.test(x.content||'')))throw Error('Bot-specific public crawler restriction');
 const body=html.match(/<body\b[^>]*>([\s\S]*?)<\/body\s*>/i)?.[1]||'';
 const inv=renderedContentInventory(body);
 if(inv.h1!==1||inv.totalH1!==1)throw Error(`Expected exactly one nonempty visible H1; found ${inv.h1} visible, ${inv.totalH1} total`);
 if(![...inv.links].some(p=>p.startsWith('/')&&!p.startsWith('//')))throw Error('No crawlable internal link');
 return {h1:inv.h1,internalLinks:[...inv.links].filter(p=>p.startsWith('/')&&!p.startsWith('//')).length};
}
