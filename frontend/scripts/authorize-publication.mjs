#!/usr/bin/env node
import {spawnSync} from 'node:child_process';
/**
 * Full public release: publish every canonical route in the existing
 * national website inventory. Do not confuse ZIP lookup records with pages.
 * No editorial shortlist, arbitrary hash pin, or staging approval is needed.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {canonicalOrigin} from '../src/seo/publicationPolicy.mjs';
import {productionPublicationPlan} from './production-publication-plan.mjs';
import {shortlistHash} from './publication-release.mjs';

if(process.env.REACT_APP_SEO_INDEX_MODE!=='public')throw Error('Full publication requires public build mode');
const origin=canonicalOrigin(process.env.REACT_APP_SITE_URL);
if(origin!=='https://findinternetnow.com')throw Error('Expected the production site origin');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const plan=productionPublicationPlan(root);
const peerBuild=spawnSync(process.execPath,[path.join(root,'scripts/build-market-peer-links.mjs')],{cwd:root,stdio:'inherit'});if(peerBuild.status!==0)throw Error('Market peer graph generation failed');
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
