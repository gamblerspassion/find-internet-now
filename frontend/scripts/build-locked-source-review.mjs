/** Source evidence for the restored plan, distinct from public editorial approval. */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {evaluateCurrentSourceReview} from './current-source-review.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),D=path.join(root,'public/data');
const cache=new Map(),read=p=>{if(!cache.has(p)){const f=path.join(D,p);cache.set(p,fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')):null);}return cache.get(p);};
const {manifest,newlyHeld,newlyEligible}=evaluateCurrentSourceReview(read('seo/locked-city-first-manifest.json'),read);
const review=new Set(manifest.sourceReviewEligiblePaths),counts=manifest.sourceReviewCounts;
const dryRun=process.argv.includes('--dry-run');
if(!dryRun)fs.writeFileSync(path.join(D,'seo/locked-city-first-manifest.json'),JSON.stringify(manifest)+'\n');
const summary={dryRun,reviewEligible:review.size,counts,remaining:manifest.candidateTotal-review.size,holdReasons:Object.fromEntries([...new Set(Object.values(manifest.lookupOnlyReasons))].map(reason=>[reason,Object.values(manifest.lookupOnlyReasons).filter(r=>r===reason).length])),newlyHeld,newlyEligible,publicApproval:false};
if(!dryRun)fs.writeFileSync(path.join(root,"release-evidence/locked-city-first-restoration/SOURCE_REVIEW_QA.json"),JSON.stringify(summary,null,2)+"\n");
console.log(JSON.stringify(summary,null,2));
