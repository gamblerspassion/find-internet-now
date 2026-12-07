import {useRef,useState,useEffect} from 'react';
import {LockKeyhole} from 'lucide-react';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription,DialogTrigger,DialogClose} from '@/components/ui/dialog';
import {previewIdentityDigits,formatPreviewIdentity,completePreviewIdentity} from '@/content/identityEntryPreview.mjs';
/** Mirror the Internet 4 ALL signup modal. The confirmed digits are returned
 * to the parent only for the authorized service-request payload; this input
 * is cleared on confirmation and close. */
export default function IdentityEntryPreview({open,onOpenChange,provider,identityStyle,completed,onComplete}){
 const input=useRef(null),[ready,setReady]=useState(false),[viewport,setViewport]=useState({});
 useEffect(()=>{if(!open||typeof window==='undefined')return;const vv=window.visualViewport;const update=()=>{if(vv)setViewport({'--fin-identity-top':(vv.offsetTop+vv.height/2)+'px','--fin-identity-height':Math.max(100,vv.height-20)+'px'});};update();vv?.addEventListener('resize',update);vv?.addEventListener('scroll',update);return()=>{vv?.removeEventListener('resize',update);vv?.removeEventListener('scroll',update);};},[open]);
 const clear=()=>{if(input.current)input.current.value='';setReady(false);};
 useEffect(()=>{if(!open)clear();},[open]);
 const confirm=()=>{if(!completePreviewIdentity(input.current?.value))return;const digits=previewIdentityDigits(input.current.value);clear();onComplete(digits);onOpenChange(false);};
 return <Dialog open={open} onOpenChange={v=>{if(!v)clear();onOpenChange(v);}}><DialogTrigger asChild><button type="button" className={`fin-identity-trigger fin-identity-bar${completed?' is-complete':''}`} style={identityStyle} aria-label={completed?'Identity information provided':`Verify identity, required by ${provider}`} data-testid="request-identity-trigger"><LockKeyhole size={14} aria-hidden="true"/><strong>{completed?'Identity Information Provided':'Verify Identity'}</strong><span aria-hidden="true">{completed?'✓':'*'}</span></button></DialogTrigger>
 <DialogContent className="fin-identity-modal fin-identity-viewport" style={{...identityStyle,...viewport}} onOpenAutoFocus={e=>{e.preventDefault();document.activeElement?.blur?.();}} data-testid="request-identity-entry-dialog"><DialogHeader><div className="fin-identity-lock"><LockKeyhole size={24} aria-hidden="true"/></div><DialogTitle className="fin-identity-title">Identity Verification</DialogTitle><DialogDescription>Required by {provider}</DialogDescription></DialogHeader>
 <p className="fin-identity-preview-note">Enter your Social Security Number (SSN) for your service request. Check all nine digits before confirming.</p>
 <label className="fin-identity-entry-label">Social Security Number (SSN)<input ref={input} type="text" inputMode="numeric" autoComplete="off" spellCheck={false} maxLength={11} placeholder="123-45-6789" aria-describedby="fin-identity-entry-help" data-testid="request-identity-entry" className="fin-input mt-1" onChange={e=>{e.target.value=formatPreviewIdentity(e.target.value);setReady(completePreviewIdentity(e.target.value));}} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();confirm();}}}/></label>
 <p id="fin-identity-entry-help" className="fin-identity-entry-help">Enter nine digits; hyphens are added automatically.</p>
 <button type="button" className="fin-identity-provider" disabled={!ready} onClick={confirm} data-testid="request-identity-confirm">Confirm →</button><DialogClose asChild><button type="button" className="fin-identity-cancel">Cancel</button></DialogClose>
 </DialogContent></Dialog>;
}
