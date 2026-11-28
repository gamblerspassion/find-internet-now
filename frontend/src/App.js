import {TOOL_PATHS} from "@/content/consumerTools.mjs";
import {STUDY_PATHS} from "@/content/originalBroadbandStudies.mjs";
import { useEffect } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import { MainLayout } from "@/layouts/MainLayout";
import { COMMERCIAL_LANDINGS } from "@/content/commercialLandingPages.mjs";
import {PROVIDER_EXPANSION_PATHS} from "@/content/providerExpansion.mjs";
import { INFO_PAGES } from "@/content/editorial";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

/** Router-agnostic route table: wrapped by BrowserRouter (client) or StaticRouter (prerender). */
export default function App({ pages }) {
  const { Home, ZipPage, ProviderCityPage, ProviderStatePage, StatePage, CityPage, NamedLocalAreaPage, ProvidersPage, ProviderPage, ComparePage, ResearchHome, ResearchArticle, TechIndex, TechGuide, InfoPage, NotFound, ExplorePage, IntentPage, ProviderExpansionPage, ToolsAndStudies } = pages;
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<MainLayout />}>
          <Route index element={<Home />} />
          <Route path="find" element={<ExplorePage mode="find" />} />
          {Object.keys(COMMERCIAL_LANDINGS).map(intent=><Route key={intent} path={intent} element={<IntentPage intent={intent}/>}/>)}
          <Route path="moving" element={<IntentPage intent="moving" />} />
          <Route path="lower-bill" element={<IntentPage intent="lower-bill" />} />
          <Route path="disconnected" element={<IntentPage intent="disconnected" />} />
          <Route path="explore" element={<ExplorePage mode="explore" />} />
          <Route path="zip/:zip" element={<ZipPage />} />
          <Route path="local-guides/:state/:city/:topic" element={<CityPage localGuide/>}/>
          <Route path="internet/:state" element={<StatePage />} />
          <Route path="internet/:state/:city" element={<CityPage />} />
          <Route path="internet/:state/:city/areas/:area" element={<NamedLocalAreaPage />} />
          <Route path="internet/:state/:city/:brand" element={<ProviderCityPage />} />
          <Route path="providers" element={<ProvidersPage />} />
          {[...TOOL_PATHS,...STUDY_PATHS].map(p=><Route key={p} path={p.slice(1)} element={<ToolsAndStudies/>}/>)}
          {PROVIDER_EXPANSION_PATHS.map(p=><Route key={p} path={p.slice(1)} element={<ProviderExpansionPage/>}/>)}
          <Route path="providers/:providerId" element={<ProviderPage />} />
          <Route path="providers/:providerId/:state" element={<ProviderStatePage />} />
          <Route path="compare" element={<ComparePage />} />
          <Route path="compare/:pair" element={<ComparePage />} />
          <Route path="research" element={<ResearchHome />} />
          <Route path="research/:slug" element={<ResearchArticle />} />
          <Route path="technology" element={<TechIndex />} />
          <Route path="technology/:tech" element={<TechGuide />} />
          {Object.keys(INFO_PAGES).map((slug) => <Route key={slug} path={slug} element={<InfoPage slug={slug} />} />)}
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </>
  );
}
