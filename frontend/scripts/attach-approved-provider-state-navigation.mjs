/** Attach publication-approved navigation to the existing state/provider records.
 * This is display-only metadata. It doesn't change FCC facts or index decisions.
 * Run after the national SEO publication manifest is generated/reconciled.
 * Avoids loading a 16 MB national provider-city catalog at runtime just to
 * decide which local guides should receive prominent internal links.
 */
import fs from 'node:fs';
import path from 'node:path';
const ROOT=path.resolve(import.meta.dirname,'..');
const data=path.join(ROOT,'public/data');
const decisions=JSON.parse(fs.readFileSync(path.join(data,'seo/release-manifest.json'),'utf8')).decisions;
const eligible=route=>decisions[route]?.decision==='INDEX_APPROVED_SOURCE';
const summary={schema:'fin.approved-provider-state-links.audit.v1',source:'seo/release-manifest.json',
  provider_state_records:0,provider_state_city_rows:0,approved_provider_state_records:0,
  approved_parent:{local_provider:0,city_overview:0,provider_overview:0},
  all_records:{local_provider:0,city_overview:0,provider_overview:0},missing_provider_city_source:0};
for(const file of fs.readdirSync(path.join(data,'provider-states')).filter(f=>/^[A-Z]{2}\.json$/.test(f)).sort()){
  const st=file.slice(0,2).toLowerCase();
  const p=path.join(data,'provider-states',file);
  const shard=JSON.parse(fs.readFileSync(p,'utf8'));
  const cityShard=JSON.parse(fs.readFileSync(path.join(data,'provider-cities',file),'utf8'));
  for(const [brand,rec] of Object.entries(shard.providers)){
    const approvedParent=eligible(`/providers/${brand}/${st}`);
    rec.seo_publication_approved=approvedParent;
    summary.provider_state_records++;
    if(approvedParent) summary.approved_provider_state_records++;
    for(const c of rec.cities){
      const slug=c.city_slug;
      if(!cityShard.cities?.[slug]?.brands?.[brand])summary.missing_provider_city_source++;
      const kind=eligible(`/internet/${st}/${slug}/${brand}`)?'local_provider':
        eligible(`/internet/${st}/${slug}`)?'city_overview':'provider_overview';
      c.shopper_link_kind=kind;
      summary.provider_state_city_rows++;
      summary.all_records[kind]++;
      if(approvedParent)summary.approved_parent[kind]++;
    }
  }
  fs.writeFileSync(p,JSON.stringify(shard));
}
// The provider overview's state links use the same publication ledger, not
// only raw source index candidates. This also scopes Spectrum sales links.
const manifestFile=path.join(data,'provider-states/manifest.json');
const manifest=JSON.parse(fs.readFileSync(manifestFile,'utf8'));
for(const [brand,states] of Object.entries(manifest.by_brand||{}))for(const row of states)
  row.seo_publication_approved=eligible(`/providers/${brand}/${row.state.toLowerCase()}`);
fs.writeFileSync(manifestFile,JSON.stringify(manifest)+'\n');
if(summary.missing_provider_city_source) throw new Error('Provider-state rows have missing source records');
const output=path.join(ROOT,'reports/PROVIDER_STATE_APPROVED_NAVIGATION.json');
fs.mkdirSync(path.dirname(output),{recursive:true});
fs.writeFileSync(output,JSON.stringify(summary,null,2)+'\n');
console.log(JSON.stringify(summary,null,2));
