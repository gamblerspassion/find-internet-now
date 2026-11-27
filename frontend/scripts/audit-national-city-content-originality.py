#!/usr/bin/env python3
"""Complete city/ZIP source-content differentiation audit, not an AI uniqueness score.
We preserve text, calculate exact repeated findings and missing evidence, and
flag which thousands need genuinely additional local material.
"""
import csv, json, re, pathlib, hashlib, collections, statistics
ROOT=pathlib.Path(__file__).resolve().parents[1]
SRC=ROOT/'public/data/city-research';OUT=ROOT/'release-evidence/national-city-first';OUT.mkdir(parents=True,exist_ok=True)

def norm(v):return re.sub(r'\s+',' ',str(v or '').strip().lower())
rows=[];leading=collections.Counter();detail=collections.Counter();copy_counts=collections.Counter()
for f in sorted(SRC.glob('[A-Z][A-Z].json')):
    state=f.stem
    doc=json.loads(f.read_text())
    for slug,c in doc['cities'].items():
        lead=c.get('lead') or {}; findings=[v for v in [lead]+c.get('supporting',[]) if v and v.get('refs') and v.get('detail')]
        headline=norm(lead.get('headline'))
        source_details='\n'.join(v['detail'] for v in findings)
        original_refs=set(v for finding in findings for v in finding.get('refs',[]))
        measured=bool(c.get('comparisons'))
        leading[headline]+=1;detail[norm(lead.get('detail'))]+=1
        words=len(re.findall(r"[A-Za-z0-9']+",source_details))
        unique_zip_refs=len(set(v.get('zip','') for v in findings if v.get('zip')))
        rows.append({'city_url':f'/internet/{state.lower()}/{slug}','city':c['city'],'state':state,
            'lead_headline':lead.get('headline',''),'lead_zip':lead.get('zip',''),
            'findings_with_source':len(findings),'finding_words':words,
            'source_ref_count':len(original_refs),'finding_zip_count':unique_zip_refs,
            'source_periods':'|'.join(c.get('source_periods',[])),
            'speed_examples':len(c.get('speed_examples',[])),
            'measured_zip_comparisons':len(c.get('comparisons',[])),
            'area_count':c.get('residential_zip_count',0),
            'source_status':c.get('research_status',''),
            'findings_digest':hashlib.sha256(source_details.encode()).hexdigest()[:16] if source_details else '',
            'next_content_action':''})
assert len(rows)==26702,len(rows)
for r in rows:
    lead=norm(r['lead_headline']); r['same_headline_city_count']=leading[lead]
    if r['findings_with_source']==0:r['next_content_action']='RESEARCH_SOURCE_NEEDED'
    elif r['finding_words']<60:r['next_content_action']='EXPAND_UNIQUE_LOCAL_RESEARCH'
    elif r['same_headline_city_count']>80 and r['finding_words']<125:r['next_content_action']='IMPROVE_LEAD_WITH_DISTINCT_LOCAL_FINDING'
    elif r['area_count']>1 and not r['measured_zip_comparisons']:
        r['next_content_action']='MULTI_ZIP_EDITORIAL_SYNTHESIS_REVIEW'
    else:r['next_content_action']='SOURCE_DENSE_PENDING_RENDER_EDITORIAL_QA'

fields=list(rows[0]);out=OUT/'ALL_26702_CITY_RESEARCH_ORIGINALITY_QA.csv'
with out.open('w',newline='',encoding='utf-8') as f:
    w=csv.DictWriter(f,fieldnames=fields);w.writeheader();w.writerows(rows)
word_counts=[r['finding_words'] for r in rows]
summary={'cities':len(rows),'exact_unique_lead_headlines':len([k for k in leading if k]),
    'exact_unique_lead_details':len([k for k in detail if k]),
    'distinct_full_city_finding_digest':len(set(r['findings_digest'] for r in rows if r['findings_digest'])),
    'median_finding_words':statistics.median(word_counts),
    'min_finding_words':min(word_counts),'max_finding_words':max(word_counts),
    'content_action_counts':dict(collections.Counter(r['next_content_action'] for r in rows)),
    'note':'Exact source-detail uniqueness is not an independent editorial or plagiarism judgment; rendered QA and independent local evidence still matter.'}
(OUT/'CITY_CONTENT_SOURCE_DISTINCTNESS_SUMMARY.json').write_text(json.dumps(summary,indent=2)+'\n')
print(json.dumps(summary,indent=2))
