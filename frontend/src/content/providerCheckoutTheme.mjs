/** Checkout-only colors: existing brand accents, neutral readable form surfaces.
 * Adapted for FIN, not a claim of official provider UI or brand certification.
 * Keep the profile pages, logos, identity-dialog background and data untouched.
 */
import {providerProfilePresentation,providerVisualTheme} from './providerVisualTheme.mjs';
const THEMES=Object.freeze({
 verizon:['#ee001e','#141414'], frontier:['#e2231a','#171717'],
 tmobile:['#e20074','#191719'], metronet:['#e20074','#191719'],
 att:['#00a8e0','#131d25'], attfiber:['#00a8e0','#131d25'],
 spectrum:['#246bce','#141e2a'], xfinity:['#7545d9','#1c1925'],
 brightspeed:['#f6c600','#1c1c1a'], optimum:['#ff7900','#1e1b18'],
 kinetic:['#0f9c78','#172420'], starlink:['#aeb8c2','#17191b'],
 centurylink:['#147650','#17221e'], googlefiber:['#1261b0','#17212a'],
 hughesnet:['#0079bd','#15212a'], viasat:['#19a8c8','#182225'],
 breezeline:['#0678a3','#17232b'], wow:['#5a30b7','#1c1925'],
 altafiber:['#2a76c7','#17212b'], earthlink:['#18788f','#172327']
});
const ALIASES=Object.freeze({tmobilefiber:'metronet',tmobilehomeinternet:'tmobile',verizonfios:'verizon',verizon5ghome:'verizon',verizon5ghomeinternet:'verizon',attinternetair:'att',attair:'att',spectrumfiber:'spectrum',frontierfiber:'frontier',kineticfiber:'kinetic'});
export const checkoutThemeIds=Object.freeze(Object.keys(THEMES));
const rgb=hex=>hex.replace('#','').match(/../g).map(x=>parseInt(x,16));
const hex=rgb=>'#'+rgb.map(x=>Math.round(x).toString(16).padStart(2,'0')).join('');
const mix=(a,b,t)=>hex(rgb(a).map((x,i)=>x*(1-t)+rgb(b)[i]*t));
const luminance=color=>rgb(color).map(x=>{const n=x/255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4;}).reduce((v,n,i)=>v+n*[.2126,.7152,.0722][i],0);
export const checkoutContrast=(a,b)=>(Math.max(luminance(a),luminance(b))+.05)/(Math.min(luminance(a),luminance(b))+.05);
export const checkoutInk=bg=>checkoutContrast(bg,'#ffffff')>=4.5?'#ffffff':'#000000';
export function providerCheckoutPresentation(id){
 const raw=String(id||'').toLowerCase().replace(/[^a-z0-9]/g,'');const key=ALIASES[raw]||raw;
 const [accent,surface]=THEMES[key]||['#61e4c3','#152127'];
 const field=mix(surface,'#ffffff',.13),panel=mix(surface,'#ffffff',.055);
 let focus=accent;for(let i=0;i<10&&checkoutContrast(focus,field)<3;i++)focus=mix(focus,'#ffffff',.18);
 const ink='#f7f8fa',muted='#cbd0d6',border='#87919b',ready='#087d4b',readyHover='#07633c';
 const original=providerProfilePresentation(key).style;
 const identitySurface=original['--fin-profile-surface'];
 const identityAccent=key==='starlink'?'#aeb8c2':accent;
 const style={...original,'--fin-profile-surface':surface,'--fin-brand':accent,'--fin-brand-deep':accent,
 '--request-accent':accent,'--request-action-ink':checkoutInk(accent),'--fin-checkout-surface':surface,
 '--fin-checkout-field':field,'--fin-checkout-panel':panel,'--fin-checkout-ink':ink,'--fin-checkout-muted':muted,
 '--fin-checkout-border':border,'--fin-checkout-focus':focus,'--fin-checkout-ready':ready,'--fin-checkout-ready-hover':readyHover};
 const identityStyle={'--fin-identity-accent':identityAccent,'--fin-identity-surface':identitySurface,
 '--fin-identity-ink':checkoutInk(identityAccent),'--fin-identity-field':mix(identitySurface,'#ffffff',.12),
 '--fin-identity-focus':focus,'--fin-calendar-surface':surface,'--fin-calendar-focus':focus};
 return {key,accent,surface,field,panel,ink,muted,border,focus,ready,readyHover,identityAccent,identitySurface,style,identityStyle};
}
