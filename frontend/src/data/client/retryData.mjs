/** Bounded retry of temporary failures. A legitimate null result is not retried. */
export async function retryData(load,{attempts=2,delay=150,wait=ms=>new Promise(r=>setTimeout(r,ms))}={}){
 for(let i=0;;i++){try{return await load();}catch(error){if(i+1>=attempts)throw error;await wait(delay*(i+1));}}
}
