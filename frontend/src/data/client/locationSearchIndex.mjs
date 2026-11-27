/** Keep original inventory ordering and exact matching semantics. Construct city
 * summaries once instead of grouping and copying ZIP arrays on every keystroke. */
const indexes=new WeakMap();
export function locationSearchIndex(zips){
 let index=indexes.get(zips);if(index)return index;
 const byZip=new Map(),cities=new Map();
 for(const row of zips){
  byZip.set(row.zip,row);
  const key=`${row.city}|${row.state}`;let c=cities.get(key);
  if(!c){c={key,city:row.city,state:row.state,lowerCity:row.city.toLowerCase(),lowerFull:`${row.city}, ${row.state}`.toLowerCase(),count:0,center:row.center??null};cities.set(key,c);}c.count++;
 }
 index={byZip,cities:[...cities.values()]};indexes.set(zips,index);return index;
}
export function matchingZipRows(zips,prefix,limit=6){const rows=[];for(const z of zips){if(z.zip.startsWith(prefix)){rows.push(z);if(rows.length>=limit)break;}}return rows;}
export function matchingCities(zips,query,limit=5){const rows=[];for(const c of locationSearchIndex(zips).cities){if(c.lowerCity.includes(query)||c.lowerFull.startsWith(query)){rows.push(c);if(rows.length>=limit)break;}}return rows;}
