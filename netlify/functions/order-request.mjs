/** FindInternetNow multi-step order REQUEST -> EXISTING Internet4All Google Sheet.
 * This endpoint never creates a carrier order and never modifies Apps Script.
 */
import {response,clean,emailOK,phoneOK,exactZip,exactState,safeContactFields,validateSource,ref,makeLead,submitToExistingInternet4allSheet} from './internet4all-sheet.mjs';
import {validRequestPhone,validInstallDate} from '../../frontend/src/content/requestContactFields.mjs';
import {adultSignupDob} from '../../frontend/src/content/i4aSignupContract.mjs';
import {signupReceiverPayload,submitSignupReceiver} from './i4a-signup-receiver.mjs';
import {independentReceiverEnabled,submitFinReceiver} from './fin-independent-receiver.mjs';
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
  if(!adultSignupDob(dob)||(install&&!validInstallDate(install)))return response(400,{status:'error',message:'Enter a valid birth date and choose an installation date within the available window.'});
  const lead=signupReceiverPayload(input);
  if(!lead)return response(400,{status:'error',message:'Complete the required signup details and provider-specific entry step.'});
  if(independentReceiverEnabled())return submitFinReceiver(lead);
  return submitSignupReceiver(lead);
}
