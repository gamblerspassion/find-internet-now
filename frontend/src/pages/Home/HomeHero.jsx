import { Link } from "react-router-dom";
import { LocationSearch } from "@/components/search/LocationSearch";
import {homeHeroMobile,homeHeroDesktop} from "@/content/homeHeroImages.mjs";

/**
 * Search-first homepage hero. The US-focused national network background is illustrative artwork,
 * not a live serviceability map; all real map controls and coverage layers remain
 * available on /explore; local results pages use a noninteractive visual.
 *
 * This intentionally does not import MapCanvas or load any map tile/layer APIs.
 */
export function HomeHero() {
  return (
    <section className="relative overflow-hidden border-b border-line" aria-labelledby="home-h1" data-testid="home-hero">
      <div className="grid lg:block">
        <div className="relative order-2 h-[260px] bg-[#07192d] sm:h-[310px] lg:absolute lg:inset-0 lg:h-auto" data-testid="home-static-map-artwork">
          <picture className="absolute inset-0 block h-full w-full">
            <source media={homeHeroMobile.media} srcSet={homeHeroMobile.srcSet} sizes={homeHeroMobile.sizes} type="image/webp" />
            <img
              src="/images/national-network-hero.webp"
              srcSet={homeHeroDesktop.srcSet}
              sizes={homeHeroDesktop.sizes}
              alt=""
              aria-hidden="true"
              width="1672"
              height="941"
              loading="eager"
              fetchPriority="high"
              decoding="async"
              className="fin-home-desktop-map absolute inset-0 h-full w-full object-cover object-center lg:inset-auto lg:right-[-3%] lg:top-1/2 lg:h-auto lg:w-[80vw] lg:max-w-none lg:-translate-y-1/2 lg:object-contain"
              data-testid="home-static-map-image"
            />
          </picture>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#06172c]/20 via-transparent to-[#06172c]/5" aria-hidden="true" />
          <div className="pointer-events-none absolute bottom-3 right-3 rounded-md border border-white/20 bg-[#07182c]/75 px-3 py-1.5 text-[10px] font-semibold tracking-wide text-white/90 backdrop-blur-sm sm:bottom-5 sm:right-5 sm:text-xs" data-testid="home-static-map-disclosure">
            Illustrative network visualization
          </div>
        </div>
        <div className="pointer-events-none relative z-10 order-1 lg:flex lg:h-[min(685px,calc(100svh-64px))] lg:min-h-[590px] lg:items-center">
          <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-10 lg:py-10">
            <div className="fin-home-search-panel fin-map-hero-panel pointer-events-auto bg-white px-1 py-5 sm:px-3 sm:py-8 lg:w-[min(620px,43vw)] lg:max-w-[calc(100vw-72px)] lg:rounded-[28px] lg:p-10 animate-rise">
              <p className="fin-eyebrow">Internet shopping made simple</p>
              <h1 id="home-h1" className="mt-3 font-display text-[clamp(2.05rem,4.3vw,3.9rem)] lg:text-[clamp(2.1rem,3.65vw,3.7rem)] font-extrabold leading-[1.04] tracking-tight text-ink">
                Find Internet Providers <span className="text-electric">in Your Area.</span>
              </h1>
              <p className="mt-4 text-base leading-relaxed text-slate sm:text-lg">Compare home internet and WiFi plans, prices and local providers. Find a connection that fits your home.</p>
              <div className="mt-4 sm:mt-6"><LocationSearch variant="hero" autoFocus={false} placeholder="Enter address, city or ZIP" buttonLabel="See My Options" testPrefix="home-search" /></div>
              <div className="mt-5 flex flex-wrap gap-x-7 gap-y-2 text-sm font-semibold">
                <Link className="fin-link" to="/providers">Browse providers →</Link>
                <Link className="fin-link" to="/compare">Compare providers →</Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
