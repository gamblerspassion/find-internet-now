import {canonicalOrigin,canonicalPath} from '../src/seo/publicationPolicy.mjs';
const text=x=>typeof x==='string'&&x.trim().length>0;
const ownUrl=(url,origin)=>typeof url==='string'&&url.startsWith(origin+'/')&&canonicalPath(url.slice(origin.length))===url.slice(origin.length);
/** Validate the schema types actually used by FIN; never treat parseability as semantic validity. */
export function assertStructuredData(d,siteUrl,canonical){const origin=canonicalOrigin(siteUrl);if(!origin||!d||d['@context']!=='https://schema.org'||!text(d['@type']))throw Error('Invalid structured data context or type');
 const fail=()=>{throw Error('Invalid '+d['@type']+' structured data');};
 switch(d['@type']){
 case 'BreadcrumbList':if(!Array.isArray(d.itemListElement)||d.itemListElement.length<2||d.itemListElement.some((x,i)=>x['@type']!=='ListItem'||x.position!==i+1||!text(x.name)||!ownUrl(x.item,origin)))fail();break;
 case 'FAQPage':if(!Array.isArray(d.mainEntity)||!d.mainEntity.length||d.mainEntity.some(x=>x['@type']!=='Question'||!text(x.name)||x.acceptedAnswer?.['@type']!=='Answer'||!text(x.acceptedAnswer.text))||new Set(d.mainEntity.map(x=>x.name.trim().toLowerCase())).size!==d.mainEntity.length)fail();break;
 case 'Article':if(!text(d.headline)||!text(d.description)||!ownUrl(d.mainEntityOfPage,origin)||d.mainEntityOfPage!==canonical||d.publisher?.['@type']!=='Organization'||!text(d.publisher.name)||d.publisher.url!==origin+'/')fail();break;
 case 'WebSite':if(!text(d.name)||d.url!==origin+'/')fail();break;
 default:fail();
 }return true;
}
