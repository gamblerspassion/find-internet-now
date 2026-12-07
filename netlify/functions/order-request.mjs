/** FindInternetNow multi-step order REQUEST -> EXISTING Internet4All Google Sheet.
 * This endpoint never creates a carrier order and never modifies Apps Script.
 */
import {response,clean,emailOK,phoneOK,exactZip,exactState,safeContactFields,validateSource,ref,makeLead,submitToExistingInternet4allSheet} from './internet4all-sheet.mjs';
import {validRequestPhone,validInstallDate,validIsoDate,requestToday} from '../../frontend/src/content/requestContactFields.mjs';
import {coalesceLead} from './lead-dedup.mjs';
// Provider-native abuse limit; staging must verify its enforcement on both routed URLs.
export const config={rateLimit:{windowLimit:12,windowSize:60,aggregateBy:['ip','domain']}};
export async function handler(event) {
  const invalid=validateSource(event);if(invalid)return invalid;
  let input;try{input=JSON.parse(event.body);}catch{return response(400,{status:'error',message:'Invalid request.'});}
  if(!input || typeof input!=='object' || Array.isArray(input))return response(400,{status:'error',message:'Invalid request.'});
  if(input.website||!safeContactFields(input))return response(400,{status:'error',message:'Request could not be processed.'});
  const name=clean(input.name,100),email=clean(input.email,150),phone=clean(input.phone,25),street=clean(input.street,200),city=clean(input.city,100),state=clean(input.state,2).toUpperCase(),zip=clean(input.zip,5);
  if(name.length<2||!emailOK(email)||!validRequestPhone(phone)||street.length<5||city.length<2||!exactState(input.state)||!exactZip(input.zip)||input.consent!==true)
    return response(400,{status:'error',message:'Enter your name, email, phone, full service address, and consent.'});
  const dob=clean(input.dob,20),install=clean(input.install_date||input.installDate,25);
  if(dob&&(!validIsoDate(dob)||dob>requestToday()||dob<'1900-01-01')||install&&!validInstallDate(install))return response(400,{status:'error',message:'Enter a valid birth date and choose an installation date within the available window.'});
  const receipt=ref();
  const lead=makeLead(input,{formType:'signup',receipt});
  return coalesceLead(event,lead,async()=>{
    const saved=await submitToExistingInternet4allSheet(lead);
    if(!saved.ok)return {keep:!!saved.uncertain,response:response(503,{status:saved.uncertain?'delivery_unconfirmed':'error',...(saved.uncertain?{receipt}:{}),message:saved.configuration?'The original Internet4All Sheet connection is not configured yet.':saved.uncertain?'Delivery could not be confirmed. Please contact support before resubmitting.':'The original Internet4All Sheet did not acknowledge this request. Please try again.'})};
    // A positive application acknowledgement is not an independent readback of the Sheet row.
    return {keep:true,response:response(202,{status:'request_received',receipt,order_status:'not_placed',destination:'existing_internet4all_sheet',sheet_acknowledged:true,sheet_write_confirmed:false})};
  });
}
