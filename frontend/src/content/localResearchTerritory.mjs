import {localReportVisible} from './localResearchVisibility.mjs';
const validZip=z=>typeof z==='string'&&/^\d{5}$/.test(z);
export function scopeLocalDecisionExample(e){if(!e||!validZip(e.zip))return null;const pair=e.pair&&localReportVisible(e.pair,e.zip)?e.pair:null;const speed=e.speed&&localReportVisible(e.speed,e.zip)?e.speed:null;return pair||speed?{...e,pair,speed}:null;}
export function scopeLocalNetworkContrast(c){if(!c||!validZip(c.low?.zip)||!validZip(c.high?.zip)||!localReportVisible(c,c.low.zip)||!localReportVisible(c,c.high.zip))return null;return c;}
