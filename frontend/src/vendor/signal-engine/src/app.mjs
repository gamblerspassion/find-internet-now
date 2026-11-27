import {SignalMarketClient as SignalProductClient} from './signal-market-client.mjs';
import {networkChoices} from './SignalProviderZones.mjs';
import {SignalG2Map} from './SignalG2Map.mjs';
import {SignalG2Controller} from './SignalG2Controller.mjs';
import {selectMarketOffers} from './SignalG2Offers.mjs';
import {resolveOrderHref} from './SignalOrderBridge.mjs';
const $=id=>document.getElementById(id);
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const config=window.SIGNAL_G2_CONFIG||{};
const brandLogos=Object.freeze({
 frontier:'/frontier-logo.webp',kinetic:'/kinetic-logo.webp',brightspeed:'/brightspeed-logo.webp',
 optimum:'/optimum-logo.webp',earthlink:'/earthlink-logo.webp',spectrum:'/spectrum-logo.webp',
 altafiber:'/altafiber-logo.webp',verizon:'/verizon-logo.webp',metronet:'/metronet-logo.webp',
 't-mobile':'/tmobile-fiber-logo.webp',starlink:'/starlink-logo.webp'
});
function providerLogo(value){const n=String(value||'').toLowerCase();
 const key=Object.keys(brandLogos).find(k=>n.includes(k));return key?`<img class="signal-provider-logo" alt="" src="${brandLogos[key]}" loading="lazy" width="32" height="32">`:'';
}

const signalProducts=new SignalProductClient(config.productBase||'/signal/data/signal/markets/');
const tiles={...config.tiles,...Object.fromEntries(Object.entries(config.moreTiles||{}).filter(([k,v])=>v))};
let show=0;let lastMarket=null;let lastContext=null;let selectedNetworkId=null;let networkSelectionEpoch=0;
const adapter=new SignalG2Map({onZipClick:zip=>{ $('zip-input').value=zip; return search(zip); },onStateClick:fips=>controller.stateByFips(fips),maplibregl:window.maplibregl,container:$('signal-map'),preview:$('satellite-preview'),style:config.style,tiles,onMetric:m=>{if(m.kind.endsWith('error'))console.warn('SIGNAL map diagnostic',m)}});
const controller=new SignalG2Controller({base:config.assetsBase||'./assets/',map:adapter,
 onSelection:selection=>{
  ++networkSelectionEpoch;selectedNetworkId=null;adapter.clearProviderCoverage();const legend=$('provider-legend');if(legend){legend.hidden=true;legend.textContent='';}
  if(selection.kind==='zip'){
   $('market-location').textContent=[selection.market.city,selection.market.state,selection.zip].filter(Boolean).join(' · ');
   $('map-location').textContent=[selection.market.city,selection.market.state].filter(Boolean).join(', ');
   $('shop-title').innerHTML='The internet options <span>around you.</span>';
   $('shop-intro').textContent='Explore local internet providers, fiber coverage and plans for your home.';
  }else if(selection.kind==='state'){clearMarketDisplay();$('map-location').textContent=selection.state;$('market-location').textContent='Explore '+selection.state;}
  else if(selection.kind==='city'){clearMarketDisplay();$('map-location').textContent=selection.city+', '+selection.state;$('market-location').textContent='Explore '+selection.city+', '+selection.state;}
  else {resetDisplay()}
 },
 onMarket:({market,view,context})=>{
  lastMarket=market;lastContext=context;show++;
  if(!view)return;
  $('number-one').textContent=Number.isFinite(market.bsls?.total)?Math.round(market.bsls.total).toLocaleString():'—';
  $('metric-one').textContent=Number.isFinite(market.bsls?.total)?'Broadband locations':'Local network research';
  $('number-two').textContent=Number.isFinite(market.fiber_pct)?market.fiber_pct.toFixed(1)+'%':String(view.networkCards.length);
  $('metric-two').textContent=Number.isFinite(market.fiber_pct)?'ZIP fiber network footprint':'Nearby internet networks';
  $('networks-count').textContent=view.networkCards.length+' nearby networks';
  $('offer-heading').textContent='Your address. Your options.';
  if($('offer-tiers')){$('offer-tiers').hidden=true;$('offer-tiers').innerHTML='';}
  $('offer-explain').textContent='Explore local provider networks, then find the best plans and rates for your address.';
  $('address-cta').href='/check-availability?zip='+encodeURIComponent(market.zip);
  const {featured,alternatives}=selectMarketOffers(config.offers||[],market.zip,config.activeAgreements||{},market.state);
  // Shopping research draws on the same precomputed ZIP contract as future Astro pages.
  // Native G2 order eligibility takes precedence; approximate geography does not create an order link.
  const renderEpoch=show;
  signalProducts.loadZip(market.zip).then(product=>{
    if(renderEpoch!==show || !product || product.location.zip!==market.zip) return;
    const listed=product.shopping?.providers||[];
    const chosen=listed.find(p=>p.provider===product.shopping.featured_provider)||listed[0];
    const permitted=selectMarketOffers(config.offers||[],market.zip,config.activeAgreements||{},market.state);
    if(!permitted.featured && chosen){
      const plan=product.shopping.featured_plan||chosen.plans?.[0];
      $('offer-heading').innerHTML=providerLogo(chosen.provider)+escape('Explore '+chosen.provider+' internet plans');
      const tiers=$('offer-tiers');
      const offers=chosen.plans||[];
      if(tiers){
       tiers.hidden=!offers.length;
       tiers.innerHTML=offers.map((tier,i)=>`<button class="signal-tier ${tier.plan_id===plan?.plan_id?'selected':''}" type="button" data-signal-tier="${i}"><strong>${escape(tier.name)}</strong><small>${escape(tier.speed_mbps?Number(tier.speed_mbps).toLocaleString()+' Mbps':'')}</small><span>$${Number(tier.advertised_monthly_usd).toFixed(2)}/mo</span></button>`).join('');
       tiers.querySelectorAll('button[data-signal-tier]').forEach(btn=>btn.addEventListener('click',()=>{
        if(renderEpoch!==show)return;const tier=offers[Number(btn.dataset.signalTier)];
        tiers.querySelectorAll('button').forEach(x=>x.classList.toggle('selected',x===btn));
        $('offer-explain').textContent=`${tier.name} · advertised $${Number(tier.advertised_monthly_usd).toFixed(2)}/mo. Explore local options and continue to check service.`;
       }));
      }
      const prefix=plan&&Number.isFinite(Number(plan.advertised_monthly_usd))
        ? `${plan.name} · advertised from $${Number(plan.advertised_monthly_usd).toFixed(2)}/mo. ` : '';
      $('offer-explain').textContent=prefix+'Compare estimated local provider options and continue to check service at your location.';
      $('address-cta').href='/check-availability?zip='+encodeURIComponent(market.zip);
      $('address-cta').innerHTML='Explore internet plans <b>↗</b>';
      const peers=listed.filter(p=>p!==chosen).slice(0,4);
      const box=$('other-offers');
      box.hidden=peers.length===0;
      box.innerHTML=peers.length?`<div class="other-head"><span>MORE LOCAL NETWORK OPTIONS</span><small>${peers.length} more</small></div>`+
        peers.map(p=>{const offer=p.plans?.[0],price=offer?` · advertised from $${Number(offer.advertised_monthly_usd).toFixed(2)}/mo`:'';
          return `<a class="plan-alternative" href="/check-availability?zip=${encodeURIComponent(market.zip)}">${providerLogo(p.provider)}<strong>${escape(p.provider)}</strong><small>${escape(p.technology)}${escape(price)}</small><span>Explore plans →</span></a>`;
        }).join(''):'';
    }
  }).catch(err=>{console.warn('SIGNAL market product read unavailable',err)});

  if(featured){
   $('offer-heading').textContent=featured.headline||featured.name||'Featured internet plan';
   $('offer-explain').textContent=featured.description||'Check availability and select your plan.';
   $('address-cta').href=resolveOrderHref(featured,market.zip,{agreement:config.activeAgreements[featured.agreement_id]});
   $('address-cta').innerHTML='Explore featured plan <b>↗</b>';
  }else $('address-cta').innerHTML='See plans at my address <b>↗</b>';
  const alternativesBox=$('other-offers');
  alternativesBox.hidden=!alternatives.length;
  alternativesBox.innerHTML=alternatives.length?`<div class="other-head"><span>OTHER ELIGIBLE PLANS</span><small>${alternatives.length} more</small></div>`+alternatives.map(o=>`<a class="plan-alternative" href="${escape(resolveOrderHref(o,market.zip,{agreement:config.activeAgreements[o.agreement_id]}))}"><strong>${escape(o.name||o.provider_name||'Explore this plan')}</strong><small>${escape(o.description||'Check address eligibility')}</small><span>View plan →</span></a>`).join(''):'';
  const choices=networkChoices(market).filter(n=>n.percent>0&&['fiber','cable','fixed_wireless'].includes(n.medium)).slice(0,12);
  $('network-list').innerHTML=choices.map(n=>`<button type="button" class="network network-map-select" data-network="${escape(n.id)}" aria-label="Explore ${escape(n.provider)} network coverage">${providerLogo(n.provider)}<strong title="${escape(n.provider)}">${escape(n.provider)}</strong><small>${escape(n.medium.replaceAll('_',' '))} · ${n.percent.toFixed(1)}% estimated ZIP reach</small></button>`).join('')||'<div class="empty-networks">Find plans for your address.</div>';
  const label=$('networks-count');if(label)label.textContent=choices.length+' networks to explore';

 }
});
function clearMarketDisplay(){
 lastMarket=null;lastContext=null;
 $('other-offers').hidden=true;$('other-offers').innerHTML='';
 if($('offer-tiers')){$('offer-tiers').hidden=true;$('offer-tiers').innerHTML='';}
 $('offer-heading').textContent='Discover local internet options.';
 $('offer-explain').textContent='Explore local provider networks and check plans available at your address.';
 $('address-cta').href='/check-availability';
 $('address-cta').innerHTML='Find plans at my address <b>↗</b>';
 $('network-list').innerHTML='<div class="empty-networks">Search a ZIP to explore local provider networks.</div>';
 $('networks-count').textContent='Explore a ZIP to see local networks';
 $('number-one').textContent='41,721';$('metric-one').textContent='National ZIP identifiers';
 $('number-two').textContent='424K';$('metric-two').textContent='National technology records';
}
function resetDisplay(){$('other-offers').hidden=true;$('other-offers').innerHTML='';lastMarket=null;lastContext=null;$('map-location').textContent='United States';$('market-location').textContent='Explore the United States';$('shop-title').innerHTML='The best internet starts <span>right here.</span>';$('shop-intro').textContent='Search any U.S. ZIP code to explore local networks and find plans at your address.';$('number-one').textContent='41,721';$('metric-one').textContent='ZIP identifiers';$('number-two').textContent='424K';$('metric-two').textContent='technology records';$('network-list').innerHTML='<div class="empty-networks">Enter a ZIP to explore your local networks.</div>';$('networks-count').textContent='Find a ZIP to explore';$('offer-heading').textContent="See what's connected near you.";$('offer-explain').textContent='Start by entering your ZIP to explore the options in your area.';$('address-cta').href='/check-availability';$('address-cta').innerHTML='Find plans at my address <b>↗</b>'}
const search=async z=>{
 const button=$('zip-submit');button.disabled=true;button.textContent='Exploring…';
 try{const r=await controller.zip(z);if(r.found){
    if(!document.getElementById('signal-embed')) history.replaceState({},'',`#/zip/${encodeURIComponent(z)}`);
    const selectionNumber=networkSelectionEpoch;
    fetch((config.assetsBase||'./assets/')+'provider-cells/by-prefix/'+z.slice(0,3)+'.json')
      .then(resp=>resp.ok?resp.json():null).then(shard=>{
        if(selectionNumber===networkSelectionEpoch)adapter.setMarketTechnologyCells({zip:z,shard});
      }).catch(()=>{if(selectionNumber===networkSelectionEpoch)adapter.setMarketTechnologyCells({zip:z})});
   }else if(!r.stale){$('market-location').textContent='Check plans by your address';}}
 catch(err){console.warn('SIGNAL market search:',err);$('market-location').textContent='Explore options at your address';}
 finally{button.disabled=false;button.innerHTML='Explore <b>→</b>'}
};
$('zip-form').addEventListener('submit',e=>{e.preventDefault();search($('zip-input').value.trim())});
// A complete typed ZIP quietly warms market JSON, official geometry, and the flight
// path. No map movement, and no extra request for partially entered ZIPs.
let previewTimer=0;
$('zip-input').addEventListener('input',()=>{clearTimeout(previewTimer);const v=$('zip-input').value.trim();if(/^\d{5}$/.test(v))previewTimer=setTimeout(()=>controller.prefetch(v).catch(()=>{}),260)});
const home=()=>{$('zip-input').value='';if(!document.getElementById('signal-embed')) history.replaceState({},'','#/home');controller.home()};
$('reset').addEventListener('click',home);$('map-home').addEventListener('click',home);$('clear-zip').addEventListener('click',home);
$('network-list').addEventListener('click',async e=>{const b=e.target?.closest?.('[data-network]');if(!b||!lastMarket)return;const id=b.dataset.network;const choiceEpoch=++networkSelectionEpoch;const activeMarket=lastMarket;const activeZip=activeMarket.zip;
 let cells=null;
 try{const res=await fetch((config.assetsBase||'./assets/')+'provider-cells/by-prefix/'+activeZip.slice(0,3)+'.json');if(res.ok){const file=await res.json();if(file.schema==='signal-provider-h3-cells-v1'&&file.prefix===activeZip.slice(0,3)){
  const ids=file.markets?.[activeZip]?.[id];
  if(ids?.length){const [encodedReporter,frn,technology]=id.split('|');const reporter=decodeURIComponent(encodedReporter);cells={schema:file.schema,zip:activeZip,reporter,frn,technology,source_snapshot_id:file.source_snapshot_id,source_sha256:file.source_sha256,reporting_period:file.reporting_period,cells:ids};}
 }}}catch{/* Local ZIP summary remains available; no fake cells on failure. */}
 if(lastMarket?.zip!==activeZip||choiceEpoch!==networkSelectionEpoch)return;
 const legend=adapter.showProviderCoverage({market:activeMarket,networkId:id,verifiedCells:cells});if(!legend.shown)return;selectedNetworkId=id;document.querySelectorAll('.network-map-select').forEach(x=>x.classList.toggle('network-active',x.dataset.network===id));const el=$('provider-legend');if(el){el.hidden=false;el.textContent=legend.legend;}});
document.querySelectorAll('.lens').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.lens').forEach(q=>q.classList.toggle('active',q===b));adapter.setLayerMode(b.dataset.lens)}));
// Retain current map and shopping on hash transitions. No map reconstruction.
window.addEventListener('hashchange',()=>{const m=/^#\/zip\/(\d{5})$/.exec(location.hash);if(m){$('zip-input').value=m[1];search(m[1]);}else if(location.hash==='#/home')controller.home()});
const initial=/^#\/zip\/(\d{5})$/.exec(location.hash);
const embed=document.getElementById('signal-embed');
const initialZip=initial?.[1]||embed?.dataset.initialZip;
adapter.setLayerMode('night');
// Direct page entry uses the correct official state/city/ZIP geography, never a city-centroid ZIP.
// Shopping and server-address navigation never wait for WebGL or satellite tiles.
Promise.resolve().then(()=>{
 if(initialZip){$('zip-input').value=initialZip;search(initialZip)}
 else if(embed?.dataset.initialKind==='state' && embed.dataset.initialState)controller.state(embed.dataset.initialState);
 else if(embed?.dataset.initialKind==='city' && embed.dataset.initialCity && embed.dataset.initialState)controller.city(embed.dataset.initialCity,embed.dataset.initialState);
 else if(embed?.dataset.initialKind==='neighborhood' && embed.dataset.initialState && embed.dataset.initialZip){$('zip-input').value=embed.dataset.initialZip;search(embed.dataset.initialZip)}
}).catch(e=>{console.warn('SIGNAL initial location:',e)});
controller.start().catch(e=>{
 const fallback=document.getElementById('signal-engine-fallback');if(fallback)fallback.hidden=false;
 console.warn('Satellite renderer diagnostic:',e);
});
window.SIGNAL_G2_TEST={controller,adapter,search};
