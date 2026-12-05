#!/usr/bin/env node
/** Compile the existing React/Router SSR app into a single Netlify function.
 * Run only after CRA build: npm run build:spa && npm run build:server.
 * This is the low-cost alternative to ~7 GB of redundant ZIP-page HTML.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import { build } from 'esbuild';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const index=path.join(root,'build','index.html');
if(!fs.existsSync(index))throw new Error('Build the real browser app first: npm run build:spa');
const template=fs.readFileSync(index,'utf8');
if(!template.includes('<div id="root"></div>'))throw new Error('Browser template has no application root.');
fs.writeFileSync(path.join(root,'scripts','generated-ssr-template.mjs'),`export const TEMPLATE=${JSON.stringify(template)};\n`);
const out=path.resolve(root,'..','netlify','functions','fin-render.js');
const alias={name:'fin-ssr-alias',setup(b){
  b.onResolve({filter:/^@\//},args=>b.resolve(`./${args.path.slice(2)}`,{resolveDir:path.join(root,'src'),kind:args.kind}));
  b.onResolve({filter:/^(?:maplibre-gl|pmtiles)$/},args=>({path:args.path,namespace:'map-stub'}));
  b.onLoad({filter:/.*/,namespace:'map-stub'},()=>({contents:'module.exports={};',loader:'js'}));
}};
await build({entryPoints:[path.join(root,'scripts','ssr-function-entry.mjs')],bundle:true,platform:'node',format:'cjs',target:'node20',outfile:out,jsx:'automatic',loader:{'.js':'jsx','.css':'empty','.svg':'empty','.png':'empty','.webp':'empty'},plugins:[alias],define:{'process.env.NODE_ENV':'"production"','process.env.REACT_APP_LOGO_DEV_PUBLISHABLE_KEY':JSON.stringify(process.env.REACT_APP_LOGO_DEV_PUBLISHABLE_KEY||'')},minify:true,logLevel:'warning'});
console.log(`Built national SSR function: ${out} (${fs.statSync(out).size.toLocaleString()} bytes)`);
