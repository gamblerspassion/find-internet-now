import { useEffect } from "react";
import { recordShopSessionStart } from "@/analytics/shopEvents.mjs";
import { RelatedDiscovery } from "@/components/layout/RelatedDiscovery";
import { Outlet } from "react-router-dom";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";

export function MainLayout() {
  // Capture first-touch attribution before the visitor navigates to a shopping page.
  useEffect(() => { recordShopSessionStart(); }, []);
  return (
    <div className="fin-site-shell flex min-h-screen flex-col bg-mist">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-ink focus:px-4 focus:py-2 focus:text-white">Skip to content</a>
      <SiteHeader />
      <main id="main" className="flex-1">
        <Outlet />
        <RelatedDiscovery />
      </main>
      <SiteFooter />
    </div>
  );
}
