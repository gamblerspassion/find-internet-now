import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = name => fs.readFileSync(path.join(root, 'src', name), 'utf8');

test('regional map displays its imagery, highlighted outlines, controls and attribution with source-specific boundary labels', () => {
  const map = read('components/map/RegionalMap.jsx');
  assert.match(map, /<MapCanvas /);
  assert.match(map, /region=\{activeRegion\}/);
  assert.match(map, /<MapControls /);
  assert.match(map, /<MapAttribution /);
  assert.match(map, /fin-map-boundary-label/);
  const frames=read('components/map/region/routeGeographicFrame.mjs');
  assert.match(frames,/not a neighborhood boundary/);
  assert.match(frames,/not a municipal boundary/);
});

test('outline resolver emits geometry descriptors without customer-facing labels', () => {
  const resolver = read('components/map/region/resolveRegionOutline.mjs');
  for (const kind of ['state', 'place', 'zip-context', 'zcta-list']) assert.ok(resolver.includes(`kind: "${kind}"`));
  assert.doesNotMatch(resolver, /legend\s*:|boundary-legend|ZIP-area outline|Local area boundary|State boundary/);
});
