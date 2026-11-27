import { useRef } from "react";
import { MapCanvas } from "./MapCanvas";
import { MapControls } from "./MapOverlays";
import { MapAttribution } from "./SignalLensPanel";

/** Shared source-backed SIGNAL map for state, city and local provider pages.
 * Satellite + reported coverage is the fixed experience; the shopper is never
 * asked to choose Night/Day, basemap, or a technical lens.
 */
export function RegionalMap({ camera = null, focus, pins = [], onPinClick, testId = "regional-map" }) {
  const ref = useRef(null);
  const basemap = "satellite";
  return <div className="fin-map-surface relative h-full min-h-0 w-full overflow-hidden bg-[var(--fin-map-bg)]" data-testid={`${testId}-shell`}>
    <MapCanvas ref={ref} camera={camera} focus={focus} pins={pins} onPinClick={onPinClick} basemap={basemap} lens="night" testId={testId} />
    <div className="pointer-events-auto absolute right-2 top-2 z-10 sm:right-3 sm:top-3">
      <MapControls mapRef={ref} onRecenter={camera ? () => ref.current?.flyTo(camera) : undefined} scope={testId} />
    </div>
    <MapAttribution basemap={basemap} />
  </div>;
}
