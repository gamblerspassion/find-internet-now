import { usePromotion } from "@/components/providers/PromotionTerms";
import "./OnlineRequestDialog.css";
import {providerProfilePresentation} from "@/content/providerVisualTheme.mjs";
import IdentityEntryPreview from "./IdentityEntryPreview";
import {requiresI4aIdentity,validAdultDobInput,newI4aSignupReference} from "@/content/i4aSignupContract.mjs";
import { verificationFollowUp } from "@/content/requestVerificationRequirements.mjs";
import { ProviderMark } from "@/components/providers/ProviderMark";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, CheckCircle2, Loader2, LockKeyhole } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogClose } from "@/components/ui/dialog";
import { siteConfig } from "@/config/site";
import { getMarketOffers } from "@/data";
import { shopEvent, currentShopAttribution, currentShopSession } from "@/analytics/shopEvents.mjs";
import { getAddressDraft, forgetAddressDraft } from "@/data/client/addressDraft.mjs";
import { getProviderPlanExamples, checkoutRequestPlans, appendVerifiedCheckoutTiers } from "@/content/providerPlans.mjs";
import { PARTNER_PROGRAMS } from "@/data/commercial/partnerCatalog.mjs";
import { requestPreferenceChoices, canChooseRequestPath, scopedRequestOffers, requestProviderName, canSubmitRequest, sameRequestMarket, planAfterMarketEdit, requestProgramScope, resolveRequestPlan, requestPlanReady } from "@/content/requestOfferScope.mjs";
import { needForIntent } from "@/content/requestIntent.mjs";
import { customerPlanTerms, customerPlanPrice } from "@/content/customerPlanPresentation.mjs";
import PreferredInstallDate from "./PreferredInstallDate";
import {formatRequestPhone,validRequestPhone,formatDobInput,dobInputToIso,validOptionalDob,validInstallDate,displayRequestDate} from "@/content/requestContactFields.mjs";
import OptionalServiceInterests, { emptyAdditionalServices } from "./OptionalServiceInterests";

const newForm=(city,state,zip,providerId,intent="") => ({
  providerId:providerId||"",planId:"",need:needForIntent(intent),firstName:"",lastName:"",email:"",phone:"",street:"",unit:"",city:city||"",state:state||"",zip:zip||"",dob:"",installDate:"",consent:false,
});
const purposes=[['new-service','New internet service'],['switching','Switching providers'],['moving','Moving to a new address'],['upgrading','Upgrading service'],['cheaper','Looking for a better price'],['no-service','Currently without internet']];
const field="fin-input mt-1";
const US_STATES=[["AL","Alabama"],["AK","Alaska"],["AZ","Arizona"],["AR","Arkansas"],["CA","California"],["CO","Colorado"],["CT","Connecticut"],["DE","Delaware"],["DC","District of Columbia"],["FL","Florida"],["GA","Georgia"],["HI","Hawaii"],["ID","Idaho"],["IL","Illinois"],["IN","Indiana"],["IA","Iowa"],["KS","Kansas"],["KY","Kentucky"],["LA","Louisiana"],["ME","Maine"],["MD","Maryland"],["MA","Massachusetts"],["MI","Michigan"],["MN","Minnesota"],["MS","Mississippi"],["MO","Missouri"],["MT","Montana"],["NE","Nebraska"],["NV","Nevada"],["NH","New Hampshire"],["NJ","New Jersey"],["NM","New Mexico"],["NY","New York"],["NC","North Carolina"],["ND","North Dakota"],["OH","Ohio"],["OK","Oklahoma"],["OR","Oregon"],["PA","Pennsylvania"],["RI","Rhode Island"],["SC","South Carolina"],["SD","South Dakota"],["TN","Tennessee"],["TX","Texas"],["UT","Utah"],["VT","Vermont"],["VA","Virginia"],["WA","Washington"],["WV","West Virginia"],["WI","Wisconsin"],["WY","Wyoming"],["AS","American Samoa"],["GU","Guam"],["MP","Northern Mariana Islands"],["PR","Puerto Rico"],["VI","US Virgin Islands"]];
/** Internet4All's original provider -> customer info -> confirmation flow, restored in React.
 * Sends a REQUEST to the existing Internet4All Google Sheet, not a carrier order.
 * Provider-required identity details are included in the authorized signup payload.
 */
export function OnlineRequestDialog({open,onOpenChange,provider="",providerId="",city="",state="",zip="",eligibleZips=[],operatorIds=[],offer=null,initialPlanId="",intent="",initialGuided=false,initialStreet=""}) {
  const [form,setForm]=useState(()=>newForm(city,state,zip,providerId,intent));
  const [additionalServices,setAdditionalServices]=useState(emptyAdditionalServices);
  const [step,setStep]=useState(1);
  const [planPreference,setPlanPreference]=useState(null);
  const [editProvider,setEditProvider]=useState(false);
  const [guided,setGuided]=useState(Boolean(initialGuided&&!providerId));
  const [busy,setBusy]=useState(false);
  const submitting=useRef(false);
  const reference=useRef("");
  const confirmedSsn=useRef("");
  const [identityOpen,setIdentityOpen]=useState(false);
  const [identityComplete,setIdentityComplete]=useState(false);
  const stepHeading=useRef(null);
  const previousStep=useRef(1);
  useEffect(()=>{
    if(!open){previousStep.current=1;return;}
    if(previousStep.current!==step){
      const heading=stepHeading.current;
      if(heading){heading.closest('[role="dialog"]')?.scrollTo({top:0});heading.focus({preventScroll:true});}
      previousStep.current=step;
    }
  },[open,step]);
  const [result,setResult]=useState(null);
  const [feed,setFeed]=useState(null);
  const [loading,setLoading]=useState(false);
  useEffect(()=>{if(!open)return;
    const draft=getAddressDraft(zip);
    setForm({...newForm(city,state,zip,providerId,intent),planId:initialPlanId||"",street:draft?.street||initialStreet||"",city:draft?.city||city||"",state:draft?.state||state||""});
    setPlanPreference(null);reference.current="";confirmedSsn.current="";setIdentityOpen(false);setIdentityComplete(false);setStep(1);setEditProvider(false);setGuided(Boolean(initialGuided&&!providerId));setResult(null);setFeed(null);submitting.current=false;setBusy(false);setAdditionalServices(emptyAdditionalServices());
  },[open,provider,providerId,city,state,zip,initialPlanId,intent,initialGuided,initialStreet]);
  const planOnLocationEdit=(f,newState,nextZip=f.zip)=>planAfterMarketEdit({initialZip:zip,initialState:state,initialPlanId,planId:f.planId,offer,state:newState,zip:nextZip,previousZip:f.zip,previousState:f.state});
  const set=(key)=>(event)=>setForm(f=>({...f,[key]:key==='consent'?event.target.checked:event.target.value}));
  useEffect(()=>{
    if(!open||!/^[0-9]{5}$/.test(form.zip)){setFeed(null);setLoading(false);return;}
    let alive=true;setFeed(null);setLoading(true);
    const t=setTimeout(()=>getMarketOffers(form.zip,form.state).then(data=>{if(alive)setFeed({zip:form.zip,state:form.state,offers:data.offers||[]});}).catch(()=>{if(alive)setFeed(null);}).finally(()=>{if(alive)setLoading(false);}),150);
    return()=>{alive=false;clearTimeout(t);};
  },[open,form.zip,form.state]);
  const offers=useMemo(()=>scopedRequestOffers({offer,feed,initialZip:zip,initialState:state,zip:form.zip,state:form.state}),[offer,feed,zip,state,form.zip,form.state]);
  const preferences=useMemo(()=>requestPreferenceChoices(PARTNER_PROGRAMS,offers),[offers]);
  const selectedProviderId=form.providerId||"";
  const activeOffer=offers.find(p=>p.providerId===selectedProviderId)||null;
  const sameMarket=sameRequestMarket(zip,state,form.zip,form.state);
  const {programId:initialProgram,technology:selectedTechnology}=requestProgramScope({selectedId:selectedProviderId,initialId:providerId,activeOffer,initialOffer:offer,sameMarket,initialZip:zip,zip:form.zip});
  const plans=useMemo(() => {
    if(!activeOffer){
      if(!selectedProviderId)return [];
      const original=selectedProviderId===providerId?offer?.plans||[]:[];
      const known=getProviderPlanExamples(selectedProviderId,form.state,selectedProviderId===providerId?offer?.technology||'':'');
      return appendVerifiedCheckoutTiers(checkoutRequestPlans(original.filter(p=>!p.isHistoricalExample&&!p.isDemo),[...known,...original.filter(p=>p.isHistoricalExample)]),selectedProviderId===providerId?offer?.technology:null);
    }
    if(activeOffer?.requestScope)return appendVerifiedCheckoutTiers(checkoutRequestPlans(activeOffer.plans.filter(p=>!p.isHistoricalExample),activeOffer.plans.filter(p=>p.isHistoricalExample)),selectedTechnology);
    const partnerPlans = selectedProviderId ? getProviderPlanExamples(selectedProviderId, form.state, selectedTechnology).filter(
      p => (initialProgram ? p.programId === initialProgram : (!activeOffer?.programId || p.programId === activeOffer.programId)) && (!selectedTechnology || !p.technology || p.technology === selectedTechnology)
    ) : [];
    // Keep distinct catalog tiers selectable; matching live local plans come first.
    const localPlans=(activeOffer?.plans||[]).filter(p => (!initialProgram || p.programId === initialProgram) && !p.isDemo && (!selectedTechnology || !p.technology || p.technology === selectedTechnology));
    return appendVerifiedCheckoutTiers(checkoutRequestPlans(localPlans.filter(p=>!p.isHistoricalExample),[
      ...partnerPlans.filter(p=>!p.isHistoricalExample),
      ...localPlans.filter(p=>p.isHistoricalExample),
      ...partnerPlans.filter(p=>p.isHistoricalExample),
    ]),selectedTechnology);
  },[activeOffer,selectedProviderId,form.state,initialProgram,selectedTechnology,providerId,offer]);
  const selected=resolveRequestPlan(plans,form.planId,planPreference,selectedProviderId);
  const stepOneReady=requestPlanReady(selectedProviderId,guided,selected);
  const planChoices=selected&&!plans.some(p=>p.planId===selected.planId)?[selected,...plans]:plans;
  const selectedPromo=usePromotion({programId:selected?.programId,speed:selected?.downloadMbps,state:form.state,eligible:Boolean(selected&&!selected.isHistoricalExample&&!selected.isDemo&&selected.programId!=="starlink")});
  // A feed refresh can invalidate the selected ID. Never keep an invisible selection.
  useEffect(()=>{if(open&&!loading&&form.planId&&!plans.some(p=>p.planId===form.planId))setForm(f=>f.planId===form.planId&&f.providerId===form.providerId?({...f,planId:"",consent:false}):f);},[open,loading,form.planId,form.providerId,plans]);
  const verificationNote=verificationFollowUp(selected?.programId||initialProgram,selectedProviderId);
  const identityRequired=requiresI4aIdentity(selected?.programId||initialProgram,selectedProviderId);
  useEffect(()=>{confirmedSsn.current="";setIdentityOpen(false);setIdentityComplete(false);},[selectedProviderId,selected?.programId,initialProgram]);
  const selectedProviderName=guided?"Help me choose":requestProviderName({selectedId:selectedProviderId,initialId:providerId,initialName:provider,activeOffer:activeOffer||preferences.find(p=>p.providerId===selectedProviderId)});
  const branded=Boolean(providerId&&selectedProviderId&&!guided);
  const palette=branded?providerProfilePresentation(selectedProviderId).style:{};
  const brandAction=selectedProviderId==="att"?"#74d7ed":selectedProviderId==="metronet"?"#d60069":selectedProviderId==="spectrum"?"#176cc4":palette["--fin-brand-deep"]||"#176cc4";
  const brandInk=selectedProviderId==="att"?"#102b3b":"#fff";
  const identityPalette=providerProfilePresentation(selectedProviderId).style;
  const identityStyle={
   "--fin-identity-accent":identityPalette["--fin-brand"]||brandAction,
   "--fin-identity-surface":identityPalette["--fin-profile-surface"]||"#172c3e",
   "--fin-identity-ink":(["att","brightspeed"].includes(selectedProviderId)?"#10283e":"#fff"),
  };
  const next=()=>{if(step===1){if(!canChooseRequestPath(selectedProviderId,guided)||!stepOneReady)return;if(selected)setPlanPreference({providerId:selectedProviderId,plan:selected});}if(step===2&&identityRequired&&!identityComplete){setIdentityOpen(true);return;}if(step===2&&!stepOneReady){setStep(1);return;}setStep(n=>Math.min(3,n+1));}
  const back=()=>setStep(n=>Math.max(1,n-1));
  const contactName=[form.firstName.trim(),form.lastName.trim()].filter(Boolean).join(" ");
  const completeContact=Boolean(form.firstName.trim()&&form.lastName.trim()&&contactName.length<=100&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())&&validRequestPhone(form.phone)&&form.street.trim().length>=5&&form.city.trim().length>=2&&/^[A-Za-z]{2}$/.test(form.state.trim())&&/^\d{5}$/.test(form.zip)&&validAdultDobInput(form.dob)&&(!form.installDate||validInstallDate(form.installDate)));
  const validOrderHref=Boolean(sameMarket&&activeOffer?.sellable&&selected&&!selected.isDemo&&!selected.informationalOnly&&activeOffer.plans?.some(p=>p.planId===selected.planId&&!p.isHistoricalExample&&!p.isDemo&&!p.informationalOnly)&&activeOffer?.orderHref&&/^https:\/\//.test(activeOffer.orderHref)&&activeOffer.orderHref!=="#");
  async function submit(e){
    e.preventDefault();if(identityRequired&&(!identityComplete||!/^[0-9]{9}$/.test(confirmedSsn.current))){setIdentityOpen(true);return;}if(!stepOneReady||!canSubmitRequest({step,busy,completeContact,consent:form.consent})||submitting.current)return;
    submitting.current=true;
    if(!reference.current)reference.current=newI4aSignupReference();
    setBusy(true);setResult(null);
    const attribution=currentShopAttribution(form.zip);
    const session=currentShopSession();
    try{
      const response=await fetch(siteConfig.orderRequestEndpoint||"/api/order-request",{
        method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
          ...form,name:contactName,additionalServices,provider:selectedProviderName,providerId:selectedProviderId,dob:dobInputToIso(form.dob),
          planId:selected?.planId||null,planName:selected?.name||"",
          request_program_id:selected?.programId||initialProgram||"",
          order_ref:reference.current,identity_entry_complete:identityRequired?identityComplete:false,identity_verification_required:String(identityRequired),identity_verification_status:identityRequired?"provided":"not_required",...(identityRequired?{ssn:confirmedSsn.current}:{}),adult_confirmed:"true",consent_version:"fin-signup-v1",install_date:form.installDate,source:"FindInternetNow",site_source:"FindInternetNow",
          request_origin:attribution.entryPoint, map_assisted:attribution.mapAssisted, request_device:attribution.device,
          request_comparison_a:attribution.compareA||"", request_comparison_b:attribution.compareB||"",
          request_session_id:session.sessionId, request_traffic_source:session.trafficSource, request_landing_family:session.landingFamily,
          page_url:typeof window!=="undefined"?window.location.href:"https://findinternetnow.com/",website:"",
        }),
      });
      const data=await response.json().catch(()=>({}));
      if(!response.ok||data.status!=="request_received"||!data.receipt)throw new Error(data.status==="delivery_unconfirmed"&&data.receipt?`${data.message} Reference: ${data.receipt}`:data.message||"We could not send your request. Please try again.");
      setResult({ok:true,receipt:data.receipt,confirmed:data.sheet_acknowledged===true,
        mobile:additionalServices.mobile.interested, security:additionalServices.security.interested, verificationNote});
      confirmedSsn.current="";setIdentityComplete(false);
      forgetAddressDraft();
      shopEvent("request_received",{zip:form.zip,state:form.state,providerId:selectedProviderId,planId:selected?.planId||"",intent,receipt:data.receipt});
    }catch(err){setResult({ok:false,message:err.message||"We could not send your request."});shopEvent("request_failed",{zip:form.zip,providerId:selectedProviderId,intent});}
    finally{submitting.current=false;setBusy(false);}
  }
  return <Dialog open={open} onOpenChange={v=>{if(busy||submitting.current)return;if(!v){confirmedSsn.current="";setIdentityComplete(false);setResult(null);}onOpenChange(v);}}>
    <DialogContent className={`fin-request-dialog fin-request-dark fin-request-refresh fin-request-clean fin-request-night${branded?" fin-request-branded":""} max-h-[94vh] max-w-xl overflow-y-auto border-2 border-ink bg-white`} style={branded?{...palette,"--request-accent":brandAction,"--request-action-ink":brandInk}:undefined} data-brand={branded?selectedProviderId:undefined} data-testid="online-request-dialog">
      {branded&&<div className="fin-request-brandbar" data-testid="request-brand-header"><div className="fin-request-brand-logo"><ProviderMark profile={{id:selectedProviderId,name:selectedProviderName}} size="hero"/></div><span className="fin-request-brand-label">SERVICE REQUEST</span></div>}
      <DialogHeader>
        <DialogTitle className="font-display text-2xl font-bold text-ink">{branded?`Start your ${selectedProviderId==="metronet"?"T-Mobile Fiber":selectedProviderName} service`:selectedProviderId?`Request service — ${selectedProviderName}`:'Request internet service'}</DialogTitle>
        <DialogDescription>{branded?["Select your preferred plan.","Enter your contact and service information.","Review your information and submit your request."][step-1]:"Complete your service request below."}</DialogDescription>
      </DialogHeader>
      {result?.ok?<div role="status" className="fin-request-success fin-success-refined" data-testid="request-received">
        <div className="fin-success-icon"><CheckCircle2 aria-hidden="true"/></div>
        <span className="fin-success-kicker">SERVICE REQUEST COMPLETE</span>
        <h3>Request received!</h3>
        <p>Thank you, {form.firstName}. Your request is in. A specialist will contact you to confirm service at your address.</p>
        <div className="fin-success-reference"><small>YOUR REFERENCE NUMBER</small><strong>{result.receipt}</strong></div>
        <div className="fin-request-next-steps"><strong>What happens next</strong><ol><li>We review your service request.</li><li>We confirm your plan, price and installation options.</li><li>Your provider confirms activation.</li></ol></div>
        {(result.mobile||result.security)&&<p className="fin-review-terms">Additional interest: {result.mobile&&result.security?"wireless phone plans and home security":result.mobile?"wireless phone plans":"home security"}.</p>}
        <DialogClose asChild><button type="button" className="fin-success-done">Done</button></DialogClose>
      </div>:<form className="mt-2 space-y-4" onSubmit={submit} data-testid="online-request-form">
        <h3 ref={stepHeading} tabIndex={-1} className="fin-request-step-title text-lg font-bold text-ink">{[branded?"Internet plan":"Choose your internet plan", "Your service details", "Review and confirm"][step-1]}</h3>
        <ol aria-label="Order request steps" className="fin-request-progress grid grid-cols-3 gap-1 text-center text-xs font-semibold">
          {[[1,"Provider & plan"],[2,"Your details"],[3,"Confirm"]].map(([n,label])=><li key={n} aria-current={step===n?"step":undefined} className={`rounded px-1.5 py-2 ${step>=n?"bg-ice text-electric-deep":"bg-mist text-slate"}`}>{n}. {label}</li>)}
        </ol>
        {step===1&&<div className="space-y-3" data-testid="request-step-provider">
          {selected&&!branded&&<div className="fin-request-plan-summary" data-testid="request-selected-plan-summary">{!branded&&<div className="fin-request-logo-tile"><ProviderMark profile={{id:selectedProviderId,name:selectedProviderName}} size="hero"/></div>}<div><span className={`fin-request-plan-kicker${selectedPromo?" fin-request-promo":""}`}>{selectedPromo?.label||"Selected plan"}</span><strong>{selected.shortName||selected.name}</strong>{selected.marketSpecificPromotion&&<span className="fin-request-plan-note">Select-market promotion (address verification required)</span>}</div><strong className="fin-request-plan-price">{selected.isHistoricalExample ? `Previously advertised ${customerPlanPrice(selected.priceMonthly)}` : customerPlanPrice(selected.priceMonthly)}</strong></div>}
          
          <label hidden={branded&&!editProvider} className="block text-sm font-semibold text-ink">Preferred provider
            <select className={field} value={guided?"__guided__":selectedProviderId} onChange={e=>{const value=e.target.value;const help=value==="__guided__";setGuided(help);setEditProvider(false);setPlanPreference(null);setForm(f=>({...f,providerId:help?"":value,planId:"",consent:false}));}} data-testid="request-provider">
              <option value="">Select a provider</option>
              <option value="__guided__">Not sure — help me choose</option>
              {selectedProviderId&&offers.every(x=>x.providerId!==selectedProviderId)&&preferences.every(x=>x.providerId!==selectedProviderId)&&<option value={selectedProviderId}>{selectedProviderName}</option>}
              {offers.length>0&&<optgroup label="Local or requested options">{offers.map(x=><option key={x.providerId} value={x.providerId}>{x.providerName||x.providerId}</option>)}</optgroup>}
              {preferences.length>0&&<optgroup label="Other preferences — address check required">{preferences.map(x=><option key={x.providerId} value={x.providerId}>{x.providerName}</option>)}</optgroup>}
            </select>
          </label>
          {guided&&<p className="fin-request-guided-note">Tell us where you need service. We’ll help narrow down providers and plans.</p>}
          {!guided&&selectedProviderId&&!activeOffer&&<p className="fin-request-guided-note">Check your address for available plans and offers. We’ll confirm whether your preferred provider serves it.</p>}
          {loading&&<p className="text-xs text-slate" role="status">Finding internet plan options for ZIP {form.zip}…</p>}
          {planChoices.length>0&&!guided?<div className={branded?"fin-request-plan-picker":undefined} data-testid={branded&&selected?"request-selected-plan-summary":undefined}><label className="block text-sm font-semibold text-ink">Select your plan <span aria-hidden="true">*</span>
            <select className={field} value={selected?.planId||""} required onChange={e=>{const choice=planChoices.find(p=>p.planId===e.target.value);setPlanPreference(choice?{providerId:selectedProviderId,plan:choice}:null);setForm(f=>({...f,planId:e.target.value,consent:false}));}} data-testid="request-plan">
              <option value="" disabled>Select a plan</option>
              {planChoices.map(p=><option key={p.planId} value={p.planId}>{p.shortName||p.name||p.planId}{p.isHistoricalExample ? ` — previously advertised ${customerPlanPrice(p.priceMonthly)}` : p.marketSpecificPromotion ? ` — select-market offer ${customerPlanPrice(p.priceMonthly)}` : ` — ${customerPlanPrice(p.priceMonthly)}`}</option>)}
            </select>
          </label>{branded&&selected&&(selectedPromo||selected.marketSpecificPromotion)&&<p className="fin-request-plan-picker-note">{selectedPromo&&<strong>{selectedPromo.label}</strong>}{selected.marketSpecificPromotion&&<span> Select-market offer — address verification required.</span>}</p>}</div>:null}

          <label className="block text-sm font-semibold text-ink">What do you need?
            <select className={field} value={form.need} onChange={set("need")}>{purposes.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select>
          </label>
          {!guided&&selectedProviderId&&!planChoices.length&&!loading&&<p className="fin-request-guided-note" role="status">No plan is listed for this provider. Choose another provider or change your service location.</p>}
          {branded&&<button type="button" className="fin-request-change-provider" onClick={()=>setEditProvider(v=>!v)} aria-expanded={editProvider}>Change provider</button>}
          {branded&&<p className="fin-request-brand-disclosure">Service request through Find Internet Now. Plans and prices vary by address.</p>}
        </div>}
        {step===2&&<div className="space-y-3" data-testid="request-step-person">
          
          <div className="fin-request-name-grid grid gap-3"><label className="block text-sm font-semibold text-ink">First name<input value={form.firstName} onChange={set("firstName")} required maxLength={49} autoComplete="given-name" className={field} data-testid="request-first-name" /></label><label className="block text-sm font-semibold text-ink">Last name<input value={form.lastName} onChange={set("lastName")} required maxLength={50} autoComplete="family-name" className={field} data-testid="request-last-name" /></label></div>
          <div className="fin-request-contact-grid">
            <label className="block text-sm font-semibold text-ink">Email<input type="email" value={form.email} onChange={set("email")} required maxLength={150} autoComplete="email" className={field} data-testid="request-email" /></label>
            <label className="block text-sm font-semibold text-ink">Phone<input type="tel" value={form.phone} onChange={e=>setForm(f=>({...f,phone:formatRequestPhone(e.target.value)}))} required inputMode="tel" maxLength={18} autoComplete="tel-national" placeholder="(___) ___-____" aria-invalid={Boolean(form.phone&&!validRequestPhone(form.phone))} className={field} data-testid="request-phone" />{form.phone&&!validRequestPhone(form.phone)&&<span className="fin-request-field-hint" role="status">Enter a valid 10-digit US phone number.</span>}</label>
          </div>
          <div className="fin-request-address-grid">
            <label className="block text-sm font-semibold text-ink">Service street address<input value={form.street} onChange={set("street")} required maxLength={200} autoComplete="address-line1" className={field} data-testid="request-street" /></label>
            <label className="block text-sm font-semibold text-ink">Apt / unit<input value={form.unit} onChange={set("unit")} maxLength={50} placeholder="Apt 2" autoComplete="address-line2" className={field} /></label>
          </div>
          <div className="fin-request-location-grid">
            <label className="block text-sm font-semibold text-ink">City<input value={form.city} onChange={set("city")} required maxLength={100} autoComplete="address-level2" className={field} /></label>
            <label className="block text-sm font-semibold text-ink">State<select value={form.state} onChange={e=>setForm(f=>({...f,state:e.target.value.toUpperCase().slice(0,2),planId:planOnLocationEdit(f,e.target.value.toUpperCase().slice(0,2)),consent:false}))} required autoComplete="address-level1" className={field+' fin-request-state-select'} data-testid="request-state"><option value="">State</option>{US_STATES.map(([code,name])=><option key={code} value={code}>{code} — {name}</option>)}</select></label>
            <label className="block text-sm font-semibold text-ink">ZIP<input value={form.zip} onChange={e=>setForm(f=>({...f,zip:e.target.value.replace(/\D/g,"").slice(0,5),planId:planOnLocationEdit(f,f.state,e.target.value.replace(/\D/g,"").slice(0,5)),consent:false}))} required inputMode="numeric" pattern="[0-9]{5}" maxLength={5} autoComplete="postal-code" className={field} data-testid="request-zip" /></label>
          </div>
          <div className="fin-request-date-grid">
            <label className="block text-sm font-semibold text-ink">Date of birth <span aria-hidden="true">*</span><input type="text" inputMode="numeric" autoComplete="bday" placeholder="MM/DD/YYYY" maxLength={10} value={form.dob} onChange={e=>setForm(f=>({...f,dob:formatDobInput(e.target.value)}))} required aria-invalid={Boolean(form.dob&&!validAdultDobInput(form.dob))} className={field} data-testid="request-dob" />{form.dob&&!validAdultDobInput(form.dob)&&<span className="fin-request-field-hint" role="status">Enter a valid date of birth (18 or older).</span>}</label>
            <PreferredInstallDate value={form.installDate} onChange={value=>setForm(f=>({...f,installDate:value,consent:false}))} fieldClass={field} theme={identityStyle}/>
          </div>
          
          {identityRequired&&<section className="fin-request-identity-bar" aria-label="Required identity details" data-testid="request-identity-step"><IdentityEntryPreview open={identityOpen} onOpenChange={setIdentityOpen} provider={selectedProviderName} identityStyle={identityStyle} completed={identityComplete} onComplete={digits=>{confirmedSsn.current=digits;setIdentityComplete(true);}}/></section>}
          {zip && !sameMarket && <p role="status" className="rounded bg-ice p-3 text-xs text-ink">Your selected plan is retained as a preference. Availability and final pricing will be confirmed at your new address.</p>}
          {!completeContact&&<p className="text-xs text-slate">Complete the required fields to continue.</p>}
        </div>}
        {step===3&&<div className="space-y-3" data-testid="request-step-confirm">
          <div className="fin-request-review fin-review-refined" data-testid="request-review-summary">
            <div className="fin-review-plan">
              <div><small>YOUR INTERNET PLAN</small><h3>{selectedProviderName}</h3><p data-testid="request-review-plan-name">{selected?.shortName||selected?.name||"Help me choose a provider"}</p></div>
              {selected&&customerPlanPrice(selected.priceMonthly)&&<strong data-testid="request-review-plan-price">{customerPlanPrice(selected.priceMonthly)}</strong>}
            </div>
            {selected?.isHistoricalExample&&<p className="fin-review-terms">Previously advertised price. Confirm current pricing at your address.</p>}
            {selectedPromo&&<p className="fin-review-terms"><strong>{selectedPromo.headline}:</strong> {selectedPromo.terms}</p>}
            {selected&&customerPlanTerms(selected.terms)&&<p className="fin-review-terms" data-testid="request-review-plan-terms">{customerPlanTerms(selected.terms)}</p>}
            <div className="fin-review-section"><div className="fin-review-section-title"><strong>Contact details</strong><button type="button" onClick={()=>setStep(2)}>Edit</button></div><p>{contactName}</p><p>{form.phone}</p><p>{form.email}</p></div>
            <div className="fin-review-section"><div className="fin-review-section-title"><strong>Service address</strong><button type="button" onClick={()=>setStep(2)}>Edit</button></div><p>{form.street}{form.unit?`, ${form.unit}`:""}</p><p>{form.city}, {form.state} {form.zip}</p></div>
            <div className="fin-review-section fin-review-install"><div><strong>Preferred installation</strong><p>{form.installDate?displayRequestDate(form.installDate):"To be arranged"}</p></div><button type="button" onClick={()=>setStep(2)}>Edit</button></div>
            <p className="fin-review-terms">Plan availability, pricing and installation are subject to address verification.</p>
          </div>
          {!identityComplete&&verificationNote&&!identityRequired&&<p className="fin-request-verification-note" data-testid="request-verification-follow-up">{verificationNote}</p>}
          <OptionalServiceInterests value={additionalServices} onChange={setAdditionalServices} />
          <label className="fin-request-consent flex items-start gap-3 text-sm text-slate">
            <input type="checkbox" className="mt-1" checked={form.consent} onChange={set("consent")} required data-testid="request-consent" />
            <span>By submitting, I agree that Find Internet Now and its service partners may contact me by phone, text, or email about my internet order and any optional services I select.</span>
          </label>
        </div>}
        {result&&!result.ok&&<p role="alert" className="rounded border border-red-700 bg-red-50 px-3 py-2 text-sm text-ink" data-testid="request-error">{result.message}</p>}
        <div className="fin-request-actions flex gap-2">
          {step>1&&<button type="button" className="fin-btn-secondary fin-request-back flex min-h-11 items-center gap-1 px-4" onClick={back} disabled={busy}><ArrowLeft className="h-4 w-4"/> Back</button>}
          {step<3?<button type="button" onClick={next} disabled={(step===1&&!stepOneReady)||(step===2&&(!stepOneReady||!completeContact||(identityRequired&&!identityComplete)))} className={`fin-btn-primary flex min-h-11 flex-1 items-center justify-center gap-2${(step===1&&stepOneReady||step===2&&stepOneReady&&completeContact&&(!identityRequired||identityComplete))?" fin-request-submit-ready":""}`} data-testid="request-next">{step===1?"Continue":"Review request"}<ArrowRight className="h-4 w-4"/></button>
            :<button type="submit" disabled={busy||!stepOneReady||!form.consent||!completeContact||Boolean(identityRequired&&!identityComplete)} className={`fin-btn-primary flex min-h-11 flex-1 items-center justify-center gap-2${!busy&&form.consent&&completeContact&&stepOneReady&&(!identityRequired||identityComplete)?" fin-request-submit-ready":""}`} data-testid="request-submit">{busy?<><Loader2 className="h-4 w-4 animate-spin"/>Sending…</>:"Submit Service Request"}</button>}
        </div>
        {validOrderHref&&<a href={activeOffer.orderHref} target="_blank" rel="noopener noreferrer sponsored" className="fin-request-external flex w-full items-center justify-center gap-2" data-testid="request-provider-checkout">Continue to provider checkout <ArrowUpRight className="h-4 w-4"/></a>}
        {step===3&&<p className="text-xs text-dim">Plans and prices vary by address.</p>}
      </form>}
    </DialogContent>
  </Dialog>;
}
