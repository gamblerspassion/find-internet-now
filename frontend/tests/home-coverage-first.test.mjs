import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { nightCoveragePaint } from "../src/vendor/signal-engine/src/SignalNightCoverage.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = rel => fs.readFileSync(path.join(root, rel), "utf8");

test("national hero uses optimized static artwork while preserving the real location search", () => {
  const hero = read("src/pages/Home/HomeHero.jsx");
  assert.match(hero, /national-network-hero\.webp/);
  assert.match(hero, /home-static-map-disclosure/);
  assert.match(hero, /Illustrative network visualization/);
  assert.match(hero, /LocationSearch/);
  assert.match(hero, /See My Options/);
  assert.match(hero, /loading="eager"/);
  assert.doesNotMatch(hero, /^import[^\n]*(?:MapCanvas|HomeMapChrome|MapAttribution)|<MapCanvas|<HomeMapChrome|mapRef=|useState\(|onClick=|onWheel=/m);
  assert.ok(fs.statSync(path.join(root, "public/images/national-network-hero.webp")).size > 10_000);
});

test("desktop image is north-aligned and mobile uses a centered dedicated crop", () => {
  const hero = read("src/pages/Home/HomeHero.jsx");
  assert.match(hero, /<picture/);
  assert.match(hero, /srcSet=\{homeHeroMobile.srcSet\}/);
  assert.match(read("src/content/homeHeroImages.mjs"), /national-network-hero-mobile\.webp 1185w/);
  assert.match(hero, /media=\{homeHeroMobile.media\}/);
  assert.match(read("src/content/homeHeroImages.mjs"), /\(max-width: 1023px\)/);
  assert.match(hero, /lg:w-\[80vw\]/);
  assert.match(hero, /lg:right-\[-3%\]/);
  assert.match(hero, /fin-home-desktop-map/);
  assert.match(read("src/index.css"), /\.fin-home-desktop-map[\s\S]*mask-image/);
  assert.match(hero, /lg:top-1\/2/);
  assert.match(hero, /lg:w-\[min\(620px,43vw\)\]/);
  assert.ok(fs.statSync(path.join(root, "public/images/national-network-hero-mobile.webp")).size > 10_000);
});

test("the real interactive map is retained on the dedicated coverage page", () => {
  const explore = read("src/pages/Explore/ExplorePage.jsx");
  assert.match(explore, /MapCanvas/);
  assert.match(explore, /onPinClick/);
  const zip = read("src/pages/Zip/ZipHero.jsx");
  assert.match(zip, /StaticShoppingMap/);
});

test("SIGNAL national H3 night coverage is visible at initial zoom 3.6", () => {
  const expr = nightCoveragePaint()["fill-opacity"];
  assert.equal(expr[0], "interpolate");
  const zoom = 3.6;
  const idx = expr.findIndex(x => x === zoom);
  assert.ok(idx >= 0, "must explicitly support homepage starting zoom");
  const opacity = expr[idx + 1];
  assert.equal(opacity[0], "*");
  assert.ok(opacity.at(-1) > 0, "the national zoom must not hide the FCC coverage cells");
  const source = read("src/vendor/signal-engine/src/SignalG2Map.mjs");
  assert.match(source, /signal-h3_r4-fill|signal-'\+key\+'-fill/);
});
