import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
const ts=require('typescript');
const frontend=path.resolve(import.meta.dirname,'..');
const files=[
  'src/App.js','src/pages/Intent/IntentPage.jsx','src/pages/Home/Home.jsx','src/components/search/LocationSearch.jsx','src/seo/indexEligibility.js','src/seo/sitemap.ts','src/data/routeLoaders.js','src/components/map/MapCanvas.jsx','src/components/map/engine/signalEngine.js','src/data/adapters/signalGeoAdapter.ts','src/vendor/signal-engine/src/SignalNetworkMatch.mjs','src/data/adapters/providerCityAdapter.ts','src/data/providers/consumerBrandProfiles.ts','src/data/providers/providerRegistry.ts',
  'src/pages/Compare/ComparePage.jsx','src/pages/ProviderCity/ProviderCityPage.jsx','src/pages/Area/AreaPages.jsx','src/pages/Provider/ProviderPages.jsx',
  'src/pages/Zip/ZipPage.jsx','src/pages/Zip/ZipHero.jsx','src/pages/Zip/ZipSections.jsx','src/hooks/useSelection.js','src/content/shoppingSearchDestination.mjs','src/pages/ProviderState/ProviderStatePage.jsx','src/components/checkout/OnlineRequestDialog.jsx',
  'src/components/providers/ProviderCard.jsx','src/components/providers/ProviderAction.jsx','src/components/providers/ProviderList.jsx','src/components/providers/CommercialCandidatesPanel.jsx',
  'src/components/map/MarketMap.jsx','src/components/map/MapOverlays.jsx',
  'src/config/site.ts','src/content/editorial.js','src/data/client/http.ts','src/data/adapters/shoppingAdapter.ts','src/ssr/entry-server.jsx',
];

test('all modified React/TypeScript source files parse as actual JSX/TS',()=>{
 for(const relative of files){const src=fs.readFileSync(path.join(frontend,relative),'utf8');
  const output=ts.transpileModule(src,{fileName:relative,reportDiagnostics:true,compilerOptions:{jsx:ts.JsxEmit.ReactJSX,allowJs:true,target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}});
  const syntax=(output.diagnostics||[]).filter(d=>d.category===ts.DiagnosticCategory.Error);
  assert.deepEqual(syntax.map(d=>ts.flattenDiagnosticMessageText(d.messageText,'\n')),[],relative);
  assert.ok(output.outputText.length>0,relative);
 }
});

test('the provider-city React route and SSR loader are connected',()=>{
 const app=fs.readFileSync(path.join(frontend,'src/App.js'),'utf8');
 const loaders=fs.readFileSync(path.join(frontend,'src/data/routeLoaders.js'),'utf8');
 assert.match(app,/path="internet\/:state\/:city\/:brand"/);
 assert.match(loaders,/providerCity: \(st, slug, brand\)/);
 assert.match(loaders,/return loaders\.providerCity\(m\[1\]/);
});
