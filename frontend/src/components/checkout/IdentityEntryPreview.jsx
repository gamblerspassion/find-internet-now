import {useRef,useState,useEffect} from 'react';
import {LockKeyhole} from 'lucide-react';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription,DialogTrigger,DialogClose} from '@/components/ui/dialog';
import {previewIdentityDigits,formatPreviewIdentity,completePreviewIdentity} from '@/content/identityEntryPreview.mjs';
/** Mirror the Internet 4 ALL signup modal. The confirmed digits are returned
 * to the parent only for the authorized service-request payload; this input
 * is cleared on confirmation and close. */
export default function IdentityEntryPreview({open,onOpenChange,provider,identityStyle,completed,onComplete}){
 const input=useRef(null),[ready,setReady]=useState(false);
 const clear=()=>{if(input.current)input.current.value='';setReady(false);};
 useEffect(()=>{if(!open)clear();},[open]);
 const confirm=()=>{if(!completePreviewIdentity(input.current?.value))return;const digits=previewIdentityDigits(input.current.value);clear();onComplete(digits);onOpenChange(false);};
 return <Dialog open={open} onOpenChange={v=>{if(!v)clear();onOpenChange(v);}}><DialogTrigger asChild><button type="button" className="fin-btn-secondary fin-identity-trigger" style={identityStyle} data-testid="request-identity-trigger"><span className="fin-identity-trigger-icon"><LockKeyhole size={19} aria-hidden="true"/></span><span className="fin-identity-trigger-copy"><strong>{completed?'✓ Identity information provided':'Verify Identity'}</strong><small>{completed?'Ready to continue':`Required by ${provider}`}</small></span><span className="fin-identity-trigger-arrow" aria-hidden="true">→</span></button></DialogTrigger>
 <DialogContent className="fin-identity-modal" style={identityStyle} data-testid="request-identity-entry-dialog"><DialogHeader><div className="fin-identity-lock"><LockKeyhole size={24} aria-hidden="true"/></div><DialogTitle>Identity Verification</DialogTitle><DialogDescription>Required by {provider}</DialogDescription></DialogHeader>
 <p className="fin-identity-preview-note">Enter your Social Security Number (SSN) for your service request. Check all nine digits before confirming.</p>
 <label className="fin-identity-entry-label">Social Security Number (SSN)<input ref={input} type="text" inputMode="numeric" autoComplete="off" spellCheck={false} maxLength={11} placeholder="000-00-0000" data-testid="request-identity-entry" className="fin-input mt-1" onChange={e=>{e.target.value=formatPreviewIdentity(e.target.value);setReady(completePreviewIdentity(e.target.value));}} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();confirm();}}}/></label>
 <button type="button" className="fin-identity-provider" disabled={!ready} onClick={confirm} data-testid="request-identity-confirm">Confirm →</button><DialogClose asChild><button type="button" className="fin-identity-cancel">Cancel</button></DialogClose>
 </DialogContent></Dialog>;
}
