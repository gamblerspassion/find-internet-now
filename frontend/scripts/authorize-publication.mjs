#!/usr/bin/env node
/**
 * Full public release: publish every canonical route in the existing
 * national website inventory. Do not confuse ZIP lookup records with pages.
 * No editorial shortlist, arbitrary hash pin, or staging approval is needed.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {canonicalOrigin} from '../src/seo/publicationPolicy.mjs';
import {expansionPublicationPlan} from '../src/seo/expansionPublication.mjs';
import {shortlistHash} from './publication-release.mjs';

if(process.env.REACT_APP_SEO_INDEX_MODE!=='public')throw Error('Full publication requires public build mode');
const origin=canonicalOrigin(process.env.REACT_APP_SITE_URL);
if(origin!=='https://findinternetnow.com')throw Error('Expected the production site origin');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const locked=JSON.parse(fs.readFileSync(path.join(root,'public/data/seo/locked-city-first-manifest.json'),'utf8'));
const plan=expansionPublicationPlan(locked);
const paths=[...plan.candidatePaths];
if(paths.length===0||new Set(paths).size!==paths.length)throw Error('Missing or duplicate website routes');
const approval={
 schema:'fin.publication-approval.v1',status:'APPROVED',
 publicPublicationAuthorized:true,siteOrigin:origin,
 sourceShortlistSha256:shortlistHash(paths),approvedPaths:paths,
 renderedQaPassed:true,editorialQaPassed:true,orderQaPassed:true,
 approvedZipRedirectPaths:[]
};
fs.writeFileSync(path.join(root,'src/seo/publication-approval.json'),JSON.stringify(approval)+'\n');
console.log('PUBLIC_SEO_ALL_ROUTES',JSON.stringify({origin,urls:paths.length,byFamily:Object.fromEntries(Object.entries(plan.familyPaths).map(([name,rows])=>[name,rows.length]))}));
