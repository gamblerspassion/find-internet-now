/** The short inquiry flow uses the same existing Internet4All Google Sheet. */
import {response,clean,emailOK,phoneOK,exactZip,exactState,safeContactFields,validateSource,ref,makeLead,submitToExistingInternet4allSheet} from './internet4all-sheet.mjs';
import {coalesceLead} from './lead-dedup.mjs';
import {independentReceiverEnabled,submitFinReceiver} from './fin-independent-receiver.mjs';
// Provider-native abuse limit; staging must verify its enforcement on both routed URLs.
export const config={rateLimit:{windowLimit:12,windowSize:60,aggregateBy:['ip','domain']}};
export async function handler(event) {
  const invalid=validateSource(event);if(invalid)return invalid;
  let input;try{input=JSON.parse(event.body);}catch{return response(400,{status:'error',message:'Invalid request.'});}
  if(!input || typeof input!=='object' || Array.isArray(input))return response(400,{status:'error',message:'Invalid request.'});
  if(input.website||!safeContactFields(input))return response(400,{status:'error',message:'Request could not be processed.'});
  const name=clean(input.name,100),email=clean(input.email,150),phone=clean(input.phone,25),street=clean(input.street,200),zip=clean(input.zip,5);
  if(name.length<2||street.length<5||!exactZip(input.zip)||input.consent!==true||(!emailOK(email)&&!phoneOK(phone)))
    return response(400,{status:'error',message:'Complete your name, street address, ZIP, and at least one valid contact method.'});
  const receipt=ref(),lead=makeLead(input,{formType:'contact',receipt});
  return coalesceLead(event,lead,async()=>{
    if(independentReceiverEnabled()){const result=await submitFinReceiver(lead);return {keep:result.statusCode===202||result.statusCode===503,response:result};}
    const saved=await submitToExistingInternet4allSheet(lead);
    if(!saved.ok)return {keep:!!saved.uncertain,response:response(503,{status:saved.uncertain?'delivery_unconfirmed':'error',...(saved.uncertain?{receipt}:{}),message:saved.configuration?'The original Internet4All Sheet connection is not configured yet.':saved.uncertain?'Delivery could not be confirmed. Please contact support before resubmitting.':'The original Internet4All Sheet did not acknowledge this request. Please try again.'})};
    // A positive application acknowledgement is not an independent readback of the Sheet row.
    return {keep:true,response:response(202,{status:'received',receipt,destination:'existing_internet4all_sheet',sheet_acknowledged:true,sheet_write_confirmed:false})};
  });
}
