import {useRef,useState,useEffect} from 'react';
import {LockKeyhole} from 'lucide-react';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription,DialogTrigger,DialogClose} from '@/components/ui/dialog';
import {formatPreviewIdentity,completePreviewIdentity} from '@/content/identityEntryPreview.mjs';
/** Local test-only dialog. The entered value exists solely in the input DOM,
 * is never stored in React state, and is cleared on confirm/close.
 * Only a boolean completion flag leaves the component. */
export default function IdentityEntryPreview({open,onOpenChange,provider,completed,onComplete}){
 const input=useRef(null),[ready,setReady]=useState(false);
 const clear=()=>{if(input.current)input.current.value='';setReady(false);};
 useEffect(()=>{if(!open)clear();},[open]);
 const confirm=()=>{if(!completePreviewIdentity(input.current?.value))return;clear();onComplete();onOpenChange(false);};
 return <Dialog open={open} onOpenChange={v=>{if(!v)clear();onOpenChange(v);}}><DialogTrigger asChild><button type="button" className="fin-btn-secondary fin-identity-trigger"><LockKeyhole size={16} aria-hidden="true"/>{completed?'✓ Identity entry complete':'Verify Identity →'}</button></DialogTrigger>
 <DialogContent className="fin-identity-modal" data-testid="request-identity-entry-dialog"><DialogHeader><div className="fin-identity-lock"><LockKeyhole size={24} aria-hidden="true"/></div><DialogTitle>Identity Verification</DialogTitle><DialogDescription>Required by your selected provider</DialogDescription></DialogHeader>
 <p className="fin-identity-preview-note">Test mode — use dummy digits only. Nothing is submitted.</p>
 <label className="fin-identity-entry-label">Social Security Number (SSN)<input ref={input} type="text" inputMode="numeric" autoComplete="off" spellCheck={false} maxLength={11} placeholder="000-00-0000" data-testid="request-identity-entry" className="fin-input mt-1" onChange={e=>{e.target.value=formatPreviewIdentity(e.target.value);setReady(completePreviewIdentity(e.target.value));}} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();confirm();}}}/></label>
 <button type="button" className="fin-identity-provider" disabled={!ready} onClick={confirm} data-testid="request-identity-confirm">Confirm →</button><DialogClose asChild><button type="button" className="fin-identity-cancel">Cancel</button></DialogClose>
 </DialogContent></Dialog>;
}
