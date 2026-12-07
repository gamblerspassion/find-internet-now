import { useState, useEffect, useRef } from "react";
import {startVisitorLocation,awaitVisitorLocation} from "@/content/visitorLocation.mjs";
import { Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { siteConfig } from "@/config/site";

/** Request an actual callback; never claims to have qualified a home or placed an order. */
export function InternetInquiryDialog({ open, onOpenChange, zip, provider }) {
  const visitorLocation=useRef(null);
  useEffect(()=>{if(open)visitorLocation.current=startVisitorLocation();else visitorLocation.current=null;},[open]);
  const [person, setPerson] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [street, setStreet] = useState("");
  const [unit, setUnit] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [success, setSuccess] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (!siteConfig.leadEndpoint || busy) return;
    setBusy(true); setStatus("");setSuccess(false);
    try {
      const geoLocation=await awaitVisitorLocation(visitorLocation.current);
      const res = await fetch(siteConfig.leadEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: person, email, phone, street, unit, zip, provider, consent, geoLocation, website: "" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.status !== "received") throw new Error(data.status==="delivery_unconfirmed"&&data.receipt?`${data.message} Reference: ${data.receipt}`:data.message || "We couldn't send your request. Please try again.");
      setSuccess(true);
      setStatus("Your request was received. We'll use the contact information you provided to follow up about the address.");
    } catch (error) {
      setStatus(error.message || "We couldn't send your request. Please try again.");
    } finally { setBusy(false); }
  };
  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) { setStatus(""); setSuccess(false); } }}>
      <DialogContent className="max-w-lg border-2 border-ink bg-white" data-testid="inquiry-dialog">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl font-bold text-ink">Request an internet availability check</DialogTitle>
          <DialogDescription>We can review your request for {provider || "internet service"} in ZIP {zip}. This is an inquiry, not an order or a confirmed service address.</DialogDescription>
        </DialogHeader>
        {!success && <form onSubmit={submit} className="mt-3 space-y-3" data-testid="inquiry-form">
          <label className="block text-sm font-semibold text-ink">Full name <input required maxLength={100} value={person} onChange={(e)=>setPerson(e.target.value)} autoComplete="name" className="fin-input mt-1" /></label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm font-semibold text-ink">Email <input type="email" maxLength={150} value={email} onChange={(e)=>setEmail(e.target.value)} autoComplete="email" className="fin-input mt-1" /></label>
            <label className="block text-sm font-semibold text-ink">Phone <input type="tel" maxLength={25} value={phone} onChange={(e)=>setPhone(e.target.value)} autoComplete="tel" className="fin-input mt-1" /></label>
          </div>
          <p className="text-xs text-dim">Provide at least one way to reach you.</p>
          <label className="block text-sm font-semibold text-ink">Street address <input required maxLength={200} value={street} onChange={(e)=>setStreet(e.target.value)} autoComplete="street-address" className="fin-input mt-1" /></label>
          <label className="block text-sm font-semibold text-ink">Apt / unit (optional) <input maxLength={50} value={unit} onChange={(e)=>setUnit(e.target.value)} autoComplete="address-line2" className="fin-input mt-1" /></label>
          <label className="flex items-start gap-2 text-sm text-slate"><input required type="checkbox" checked={consent} onChange={(e)=>setConsent(e.target.checked)} className="mt-1" /> I request that Find Internet Now contact me about internet service at this address. </label>
          <button type="submit" disabled={busy || !consent || (!email.trim() && !phone.trim())} className="fin-btn-primary flex w-full items-center justify-center gap-2" data-testid="inquiry-submit">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />} Send my request
          </button>
        </form>}
        {status && <p role="status" className={`rounded-md px-3 py-2 text-sm ${success ? "bg-ice text-electric-deep" : "bg-flare-wash text-ink"}`} data-testid={success ? "inquiry-received" : "inquiry-error"}>{status}</p>}
      </DialogContent>
    </Dialog>
  );
}
