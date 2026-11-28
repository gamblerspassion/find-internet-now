import {useContext,useEffect,useMemo} from 'react';
import {UNSAFE_NavigationContext} from 'react-router-dom';
import {preparedDocumentDestination} from './pilotNavigation.mjs';
/** No DOM, no design change. Only a prepared pilot document enables this. */
export default function PilotDocumentNavigation({children}){
 const context=useContext(UNSAFE_NavigationContext);
 useEffect(()=>{window.__FIN_PILOT_HYDRATED__=true;},[]);
 const value=useMemo(()=>{
  if(!Array.isArray(window.__FIN_STATIC_PILOT_ROUTES__))return context;
  const original=context.navigator;
  const go=(method,to,state,options)=>{
   const target=preparedDocumentDestination(original.createHref(to),{origin:window.location.origin,pathname:window.location.pathname,state,allowlist:window.__FIN_STATIC_PILOT_ROUTES__});
   if(target&&!options?.preventScrollReset){window.location[method==='replace'?'replace':'assign'](target);return;}
   return original[method](to,state,options);
  };
  return {...context,navigator:{...original,push:(...args)=>go('push',...args),replace:(...args)=>go('replace',...args)}};
 },[context]);
 return <UNSAFE_NavigationContext.Provider value={value}>{children}</UNSAFE_NavigationContext.Provider>;
}
