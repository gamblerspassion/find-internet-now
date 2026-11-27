#!/usr/bin/env python3
"""Merge original V11 gzip all-speed state ZIP3 sidecars into the existing FIN market JSON.
This updates *source records* and is safe to rerun. Never converts FCC-reported
maxima to verified retail offers or claims unique household reach.

Input: <sidecars>/<STATE>/<ZIP3>.json.gz, schema {version: 1, state, markets:{ZIP:[[id,brand,tech,locations,down,up,t25,t100,t300,t1000,t2000],...]}}
Output: modifies <frontend>/public/data/markets/<ZIP3>.json; produces an audit report.
"""
import argparse, collections, datetime, gzip, hashlib, json, math
from pathlib import Path

TECH = {10:"dsl", 40:"cable", 50:"fiber", 60:"satellite", 61:"satellite", 70:"fixed_wireless",71:"fixed_wireless",72:"fixed_wireless"}
WIRED={"fiber","cable","dsl"}
TIER=("25","100","300","1000","2000")
PERIOD="2025-12-31"
def normalized(x):
    return " ".join(str(x or "").strip().casefold().split())
def source_record(raw,st,prefix):
    if not isinstance(raw,list) or len(raw)!=11:
        raise ValueError(f"Unexpected V11 row shape {st}/{prefix}: {raw!r}")
    pid,brand,tech,locations,down,up,*tiers=raw
    if int(tech) not in TECH: raise ValueError(f"Unexpected tech {tech!r}")
    if not str(pid).strip() or not str(brand).strip() or int(locations)<0:
        raise ValueError("Invalid provider or location counts")
    if not (math.isfinite(float(down)) and math.isfinite(float(up))) or float(down)<0 or float(up)<0:
        raise ValueError("Invalid V11 reported speed")
    if any(int(x)<0 or int(x)>int(locations) for x in tiers):
        raise ValueError("Speed-tier location counts exceed source observations")
    return {
        "provider_id":str(pid),"reporter":str(brand),"technology":TECH[int(tech)],"fcc_technology_code":int(tech),
        "reported_max_download_mbps":float(down),"reported_max_upload_mbps":float(up),
        "source_reported_locations":int(locations),
        "speed_tier_reporting_locations":{k:int(v) for k,v in zip(TIER,tiers)},
        "source":f"V11 FCC ZIP3 speed sidecar {st}_{prefix}.json.gz",
        "period":"FCC 2025-12 reporting; imported 2026-11",
        "grain":"approximate Census 2020 ZIP area x provider x technology; provider overlap possible",
    }
def fingerprint(s):
    return (str(s.get("provider_id")),normalized(s.get("reporter")),int(s.get("fcc_technology_code",-1)))
def format_mbps(x):
    return f"{float(x):,.0f}" if float(x).is_integer() else f"{float(x):,.1f}"
def speed_finding(m,st,prefix):
    # Only a directly supported local wired-vs-wired comparison.
    # Match the *same* brand AND technology to a local FCC footprint report.
    speeds=m.get("speed_summary") or []
    options={}
    for n in m.get("networks") or []:
        tech=n.get("technology")
        pct=n.get("reported_footprint_pct")
        if tech not in {"fiber","cable"} or pct is None or float(pct)<15:continue
        name=normalized(n.get("reporter"));rank=float(pct)
        for s in speeds:
            if normalized(s.get("reporter"))!=name or s.get("technology")!=tech:continue
            down=float(s["reported_max_download_mbps"])
            up=float(s["reported_max_upload_mbps"])
            if down<25:continue
            candidate={"name":s["reporter"],"down":down,"up":up,"pct":rank,"technology":tech}
            old=options.get(name)
            if old is None or (candidate["pct"],candidate["down"])>(old["pct"],old["down"]):
                options[name]=candidate
    vals=sorted(options.values(),key=lambda a:(-a["pct"],-a["down"]))
    if len(vals)<2:return None
    a,b=vals[0],vals[1]
    # The comparison is about substantial local networks, not a 1-location anomaly.
    if abs(a["down"]-b["down"])<250 and min(a["down"],b["down"])>0 and max(a["down"],b["down"])/min(a["down"],b["down"])<1.3:return None
    if a["down"]==b["down"]:return None
    faster,slower=sorted([a,b],key=lambda q:-q["down"])
    ref=f"V11:{PERIOD}:{st}:{st}_{prefix}.json.gz:ZCTA:{m['zip']}"
    key=json.dumps([m['zip'],faster['name'],slower['name'],faster['down'],slower['down'],
                    faster['technology'],slower['technology'],PERIOD],separators=(',',':'))
    finding_id='v11_'+hashlib.sha256(key.encode('utf-8')).hexdigest()[:16]
    return {
        "finding_id":finding_id,
        "source_period":PERIOD,
        "selection_status":"source_bridge_candidate",
        "evidence_source":"FCC 2025-12 reported speeds joined to same-snapshot ZIP-area wired network footprint",
        "scope":"provider-reported ZIP-area network speeds and footprint, not retail plan or address availability",
        "consumer_question_family":"speed",
        "research_module":"SPD23",
        "related_research":"fifty-six-jurisdiction-reported-gigabit-speed-ceilings",
        "category":"V11_DOWNLOAD_COMPARISON",
        "question":"How do the reported download-speed ceilings of substantial local wired networks compare?",
        "headline_candidate":f"{faster['name']} reports a higher wired download ceiling than {slower['name']}",
        "consumer_explanation":(
           f"In this ZIP-area FCC snapshot, {faster['name']} reports advertised downloads up to "
           f"{format_mbps(faster['down'])} Mbps ({faster['technology']}) compared with "
           f"{format_mbps(slower['down'])} Mbps ({slower['technology']}) for {slower['name']}. "
           f"Their separate reported footprints are approximately {faster['pct']:.1f}% and "
           f"{slower['pct']:.1f}%. These are provider-reported network observations, not "
           "retail plan quotes or a guarantee at one address."
        ),
        "measurements":{
            "network_a":faster["name"],"mbps_a":faster["down"],"network_b":slower["name"],"mbps_b":slower["down"],
            "coverage_pct_a":round(faster["pct"],2),"coverage_pct_b":round(slower["pct"],2),
            "technology_a":faster["technology"],"technology_b":slower["technology"]
        },
        "evidence_refs":[ref,f"FCC:{PERIOD}:ZCTA:{m['zip']}"],
        "significance_score":min(100,round(30+50*(faster["down"]-slower["down"])/max(faster["down"],1),1))
    }
def merge(frontend,source_dir,report_path):
    markets_dir=frontend/"public/data/markets"
    if not markets_dir.is_dir():raise FileNotFoundError(markets_dir)
    files=sorted(source_dir.glob("[A-Z][A-Z]/*.json.gz"))
    if not files:raise FileNotFoundError("No V11 state sidecars")
    summary=collections.Counter();states=collections.defaultdict(collections.Counter)
    touched=set()
    for file in files:
        st=file.parent.name.upper();prefix=file.name[:3]
        if len(prefix)!=3 or not prefix.isdigit():raise ValueError(f"Invalid prefix {file}")
        with gzip.open(file,"rt",encoding="utf8") as stream:side=json.load(stream)
        if side.get("version")!=1 or side.get("state")!=st or not isinstance(side.get("markets"),dict):
            raise ValueError(f"Invalid V11 state/prefix sidecar: {file}")
        out=markets_dir/f"{prefix}.json"
        if not out.exists():
            summary["unmatched_prefix_files"]+=1;continue
        obj=json.loads(out.read_text(encoding="utf8"))
        changed=False
        for zipcode,source_rows in side["markets"].items():
            if not (len(zipcode)==5 and zipcode.isdigit() and zipcode.startswith(prefix)):
                raise ValueError(f"Unexpected ZIP in {file}: {zipcode}")
            m=obj["markets"].get(zipcode)
            if not m or m.get("state")!=st or m.get("network_data_status")!="DIRECT":
                summary["source_zip_not_direct_match"]+=1
                continue
            rows=[source_record(row,st,prefix) for row in source_rows]
            if not rows:continue
            # Preserve one row per FCC provider AND original technology code in this ZIP.
            # Codes 70, 71 and 72 all map to fixed-wireless for display, but must
            # remain distinct in the source evidence.
            dedup={}
            for row in rows:
                k=fingerprint(row)
                old=dedup.get(k)
                if old is not None:
                    # Repeated identities across files/source could double count:
                    # retain the strongest single observation instead.
                    if row["source_reported_locations"]>old["source_reported_locations"]:
                        dedup[k]=row
                else:dedup[k]=row
            rows=sorted(dedup.values(),key=lambda o:(0 if o["technology"] in WIRED else 1,-o["reported_max_download_mbps"],o["reporter"],o["fcc_technology_code"]))
            if m.get("speed_summary",[])!=rows:
                m["speed_summary"]=rows
                changed=True;summary["new_or_repaired_speed_zip"]+=1
            else:summary["identical_speed_zip"]+=1
            if PERIOD not in m.get("source_periods",[]):
                m.setdefault("source_periods",[]).append(PERIOD);changed=True
            # QA fields are part of the persisted record even when source rows are identical.
            qa=m.setdefault("qa",{})
            wanted={"v11_speed_included":True,"v11_speed_rows":len(rows),"v11_speed_source_period":PERIOD}
            if any(qa.get(key)!=value for key,value in wanted.items()):
                qa.update(wanted);changed=True
            old_findings=m.get("findings",[])
            finding=speed_finding(m,st,prefix)
            # Replacing an outdated V11 finding is safe; legacy/source findings
            # of other categories must never be discarded.
            prior=[f for f in old_findings if f.get("category")=="V11_DOWNLOAD_COMPARISON"]
            if finding is not None and prior!=[finding]:
                old_findings=[f for f in old_findings if f.get("category")!="V11_DOWNLOAD_COMPARISON"]+[finding]
                m["findings"]=old_findings;changed=True
                summary["new_or_repaired_source_speed_findings"]+=1
            elif finding is None and prior:
                old_findings=[f for f in old_findings if f.get("category")!="V11_DOWNLOAD_COMPARISON"]
                m["findings"]=old_findings;changed=True
                summary["removed_stale_speed_findings"]+=1
            if m["qa"].get("finding_count")!=len(old_findings):
                m["qa"]["finding_count"]=len(old_findings);changed=True
            summary["source_rows_integrated"]+=len(rows)
            states[st]["zip_areas"]+=1
            states[st]["source_rows"]+=len(rows)
        summary["source_files"]+=1;states[st]["sidecar_files"]+=1
        if changed:
            out.write_text(json.dumps(obj,ensure_ascii=False,separators=(",",":")),encoding="utf8")
            touched.add(prefix)
            summary["market_shards_modified"]+=1
    total=0;with_speed=0;direct=0;findings=0;context_exclusions=[]
    for p in sorted(markets_dir.glob("*.json")):
        d=json.loads(p.read_text());cleaned=False
        total+=len(d["markets"])
        for z,m in d["markets"].items():
            # Older pre-merged states accidentally attached local speed claims to
            # postal ZIPs without a directly matching FCC Census ZCTA. They are
            # never address/ZIP-local evidence and must not appear in UI or SEO.
            if m.get("network_data_status")!="DIRECT" and m.get("speed_summary"):
                context_exclusions.append({"zip":z,"state":m.get("state"),
                   "reason":"No direct matching FCC ZCTA; speed observations cannot be presented as ZIP-local",
                   "original_speed_rows":m["speed_summary"]})
                m["speed_summary"]=[]
                q=m.setdefault("qa",{})
                q["v11_speed_included"]=False
                q["v11_speed_rows"]=0
                q["v11_speed_excluded_context_only"]=True
                old=m.get("findings",[])
                m["findings"]=[f for f in old if f.get("category") not in
                   ("V11_DOWNLOAD_COMPARISON","V11_UPLOAD_COMPARISON")]
                q["finding_count"]=len(m["findings"])
                cleaned=True
                summary["context_only_speed_rows_excluded"]+=1
            direct+=m.get("network_data_status")=="DIRECT"
            with_speed+=bool(m.get("speed_summary"))
            findings+=bool(m.get("findings"))
        if cleaned:
            p.write_text(json.dumps(d,ensure_ascii=False,separators=(",",":")),encoding="utf8")
            touched.add(p.stem)
    if context_exclusions:
        # This private report is not part of the public data output.
        excluded_path=report_path.parent/"V11_CONTEXT_ONLY_SPEED_EXCLUSIONS.json"
        excluded_path.parent.mkdir(parents=True,exist_ok=True)
        excluded_path.write_text(json.dumps(context_exclusions,indent=2))
    result={
        "generated_at_utc":datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "build":"V11 speed merge — source backed",
        "source_state_folders":len(states),
        "source_states":sorted(states),
        "input_speed_sidecar_files":len(files),
        "site_market_shards":len(list(markets_dir.glob("*.json"))),
        "site_market_count":total,"direct_network_markets":direct,
        "speed_enriched_market_count":with_speed,
        "research_markets":findings,
        "counts":dict(summary),
        "state_reports":{k:dict(v) for k,v in sorted(states.items())},
        "source_basis":"FCC 2025-12 provider-reported maxima, ZIP approximations by Census 2020 crosswalk, not exact home availability",
        "preserves_commercial_offers":True,
        "notes":"All other jurisdictions stay as originally recorded. Run again with remaining state folders to expand deterministically.",
    }
    report_path.parent.mkdir(parents=True,exist_ok=True)
    report_path.write_text(json.dumps(result,indent=2))
    print(json.dumps(result,indent=2))
    return result
if __name__=="__main__":
    ap=argparse.ArgumentParser()
    ap.add_argument("--frontend",type=Path,required=True)
    ap.add_argument("--sidecars",type=Path,required=True)
    ap.add_argument("--report",type=Path,required=True)
    a=ap.parse_args()
    merge(a.frontend,a.sidecars,a.report)
