import { useEffect, useState } from "react";
import { resourceCache } from "../data";
import { loadRouteOnce, cacheableRouteResult } from "../data/client/resourceRequests.mjs";

/** Prevent the previous route's result from ever rendering under a new URL. */
export function useResource({ key, load }) {
  const cached=()=>resourceCache.has(key)?{status:"success",data:resourceCache.get(key)}:{status:"loading"};
  const [state,setState]=useState(()=>({key,...cached()}));
  useEffect(()=>{
    let alive=true;
    if(resourceCache.has(key)){setState({key,...cached()});return;}
    setState({key,status:"loading"});
    loadRouteOnce(key,load).then(data=>{
      if(cacheableRouteResult(data))resourceCache.set(key,data);
      if(alive)setState({key,status:"success",data});
    }).catch(e=>{if(alive)setState({key,status:"error",message:e?.message||"Failed to load data"});});
    return ()=>{alive=false;};
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[key]);
  return state.key===key?state:cached();
}
