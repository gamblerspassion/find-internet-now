import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "@/index.css";
import "./styles/provider-showcase.css";
import App from "@/App";
import { prepareClientPages } from "@/clientPages";
import PilotDocumentNavigation from "./delivery/PilotDocumentNavigation";
import { resourceCache, registerCoverageLayer } from "@/data";
import {readRoutePreload} from './data/client/routePreload.mjs';
import { setMapEngine } from "@/components/map/engine/override.mjs";

// Preview instrumentation is not part of a production shopping page.
if (process.env.NODE_ENV === "development") {
  window.addEventListener("error", e => { if(e.error instanceof DOMException && e.error.name === "DataCloneError" && e.message?.includes("PerformanceServerTiming")){e.stopImmediatePropagation();e.preventDefault();} }, true);
  const preview = document.createElement("script");
  preview.src = "https://assets.emergent.sh/scripts/emergent-main.js";
  preview.async = true;
  document.head.appendChild(preview);
}

// Hydration uses inert JSON and preserves the completed server document.
// Legacy HTML remains supported during a version transition.
let routePreload;

// Integration hooks for the existing FIN map engine / data QA (see DATA_INTEGRATION.md).
window.FIN = { registerCoverageLayer, setMapEngine };

const rootEl = document.getElementById("root");
async function start() {
  try {
    const pages = await prepareClientPages(window.location.pathname);
    if(routePreload===undefined)routePreload=readRoutePreload(document,window);
    if(rootEl.hasChildNodes()&&!routePreload)throw Error('Missing server route data');
    resourceCache.seed(routePreload);
    const tree = (
      <React.StrictMode>
        <BrowserRouter>
          <PilotDocumentNavigation><App pages={pages} /></PilotDocumentNavigation>
        </BrowserRouter>
      </React.StrictMode>
    );
    if (rootEl.hasChildNodes() && routePreload) ReactDOM.hydrateRoot(rootEl, tree);
    else ReactDOM.createRoot(rootEl).render(tree);
  } catch {
    // Preserve readable server HTML when a route chunk is temporarily unreachable.
    const status = document.createElement("div");
    status.setAttribute("role", "status");
    status.className = "fin-container py-3";
    status.textContent = "Interactive features could not load. ";
    const retry = document.createElement("button");
    retry.className = "fin-link";
    retry.type = "button";
    retry.textContent = "Try again";
    retry.onclick = () => { status.remove(); start(); };
    status.appendChild(retry);
    rootEl.before(status);
  }
}
start();
