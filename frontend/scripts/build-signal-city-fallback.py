#!/usr/bin/env python3
"""Build conservative map camera fallbacks from *existing* city-specific ZIP camera evidence.

The source has 28,527 city shopping records but its original mapped camera file
only recognizes a subset. This does not geocode addresses or infer polygons.
State/regional-only ZIP camera estimates are rejected rather than displayed as
precise city locations. The map controller uses the existing statewide overview
for these unsupported city names.
"""
from __future__ import annotations
from collections import Counter
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MAP = ROOT / "public/signal/assets"
OVERVIEWS = ROOT / "public/data/overviews/cities_by_state"
DEST = MAP / "official-cameras/city-fallback-by-state"
PRECISE = {"site_zip_to_city_center", "matching_city_center"}

def build():
    zip_cameras = {}
    for p in sorted((MAP / "camera/by-prefix").glob("*.json")):
        for zip_code, record in json.loads(p.read_text()).get("centers", {}).items():
            zip_cameras[zip_code] = record
    official = json.loads((MAP / "official-cameras/cities.json").read_text())["cities"]
    DEST.mkdir(parents=True, exist_ok=True)
    counters = Counter()
    per_state = {}
    for p in sorted(OVERVIEWS.glob("*.json")):
        d = json.loads(p.read_text())
        state = d["state"]
        fallback = {}
        unsupported = []
        for slug, row in d["cities"].items():
            counters["all_city_routes"] += 1
            key = f"{str(row['city']).strip().lower()}|{state}"
            if key in official:
                counters["original_city_map_exact"] += 1
                continue
            camera_records = []
            for z in row.get("zips", []):
                record = zip_cameras.get(z["zip"])
                if record and record.get("method") in PRECISE and len(record.get("center", [])) == 2:
                    camera_records.append(record)
            if not camera_records:
                counters["state_overview_only"] += 1
                unsupported.append(slug)
                continue
            # Repeat camera center is normal: multiple postcodes share a city-level
            # map position. Pick the most commonly supplied original city location.
            points = Counter(tuple(c["center"]) for c in camera_records)
            point, supporting = points.most_common(1)[0]
            fallback[key] = {
                "center": list(point),
                "zoom": 9.0,
                "basis": "existing_city_context_camera",
                "supporting_zip_cameras": supporting,
            }
            counters["existing_zip_city_camera_fallback"] += 1
        (DEST / f"{state}.json").write_text(json.dumps({
            "schema": "signal-city-camera-fallback-v1",
            "state": state,
            "cities": fallback,
        }, ensure_ascii=False, separators=(",", ":")))
        per_state[state] = {"existing_zip_city_camera_fallback": len(fallback), "state_overview_only": len(unsupported)}
    result = {
        "status": "PASS" if counters["all_city_routes"] == sum(counters[x] for x in ("original_city_map_exact", "existing_zip_city_camera_fallback", "state_overview_only")) else "FAIL",
        "total_city_routes": counters["all_city_routes"],
        "existing_original_city_map_names": counters["original_city_map_exact"],
        "extra_city_camera_fallbacks": counters["existing_zip_city_camera_fallback"],
        "city_routes_without_location_specific_camera": counters["state_overview_only"],
        "zip_camera_source_count": len(zip_cameras),
        "per_state": per_state,
        "method": "Original city cameras, then existing city-specific ZIP camera evidence. No state/context center is labeled an exact city location.",
    }
    (ROOT / "reports/SIGNAL_CITY_CAMERA_FALLBACK_AUDIT.json").write_text(json.dumps(result, indent=2))
    print(json.dumps({k:v for k,v in result.items() if k != "per_state"}, indent=2))
    if result["status"] != "PASS":
        raise SystemExit(1)

if __name__ == "__main__": build()
