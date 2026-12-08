/** Link only to a destination in the exact authorized publication cohort.
 * This is navigation, never a redirect or a change to a shopping query.
 */
import {canonicalLocalParent} from './localParentAliases.mjs';
export function makeCanonicalNavigation(paths=[]){
 const allowed=new Set(paths);
 return Object.freeze({
  has(route){return allowed.has(route);},
  providerState(brand,state){const route='/providers/'+brand+'/'+String(state||'').toLowerCase();return allowed.has(route)?route:null;},
  zipCity(cityHub,state){if(typeof cityHub!=='string')return null;const route=canonicalLocalParent(cityHub),st=String(state||'').toLowerCase();return /^\/internet\/[a-z]{2}\/[a-z0-9-]+$/.test(route)&&route.split('/')[2]===st&&allowed.has(route)?route:null;}
 });
}
