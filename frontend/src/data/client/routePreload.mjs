export const ROUTE_PRELOAD_ID='fin-route-preload';
export function serializeRoutePreload(data){return JSON.stringify(data||{}).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');}
export function readRoutePreload(doc,win){
 const node=doc.getElementById(ROUTE_PRELOAD_ID);
 const data=node?JSON.parse(node.textContent):win.__FIN_PRELOAD__;
 if(data==null)return null;
 if(typeof data!=='object'||Array.isArray(data))throw Error('Invalid route preload');
 return data;
}
