import { useState } from "react";
import { Loader2, ShieldCheck, Hourglass, AlertTriangle, BarChart3 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { checkAddressAvailability } from "@/data";
import { siteConfig } from "@/config/site";
import { fmtMbps, fmtPct } from "./ProviderMark";

function ResultPanel({ result }) {
  if (!result) return null;
  const map = {
    pending: { Icon: Hourglass, cls: "border-flare bg-flare-wash", title: "Address qualification pending" },
    qualified: { Icon: ShieldCheck, cls: "border-electric bg-ice", title: "Service confirmed at this address" },
    not_qualified: { Icon: AlertTriangle, cls: "border-ink bg-mist", title: "Not available at this address" },
    error: { Icon: AlertTriangle, cls: "border-red-700 bg-red-50", title: "Couldn't check this address" },
  }[result.status];
  return (
    <div className={`mt-4 rounded-md border-2 p-4 ${map.cls}`} role="status" data-testid={`availability-result-${result.status}`}>
      <p className="flex items-center gap-2 font-semibold text-ink"><map.Icon className="h-4 w-4" aria-hidden="true" /> {map.title}</p>
      <p className="mt-1 text-sm text-slate">{result.message || (result.status === "qualified" ? "Plans returned by the provider's qualification service." : "")}</p>
    </div>
  );
}

/** Address qualification is a distinct step from the geographic estimates shown on the page. */
export function AvailabilityDialog({ open, onOpenChange, zip, option, options = [] }) {
  const [line1, setLine1] = useState("");
  const [unit, setUnit] = useState("");
  const [z, setZ] = useState(zip || "");
  const [providerId, setProviderId] = useState(option?.providerId || "");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const current = options.find((o) => o.providerId === (providerId || option?.providerId)) || option;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setResult(await checkAddressAvailability({ line1, unit, zip: z, providerId: providerId || option?.providerId || null }));
    setBusy(false);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) setResult(null); }}>
      <DialogContent className="max-w-lg border-2 border-ink bg-white p-0 sm:rounded-lg" data-testid="availability-dialog">
        <div className="fin-rule rounded-t-lg" />
        <div className="p-6">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-bold text-ink">Check availability</DialogTitle>
            <DialogDescription className="text-slate">Confirm which plans can actually be installed at your address.</DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} className="mt-5 space-y-3">
            <label className="block text-sm font-semibold text-ink">Street address
              <input className="fin-input mt-1.5" value={line1} onChange={(e) => setLine1(e.target.value)} placeholder="123 Main St" autoComplete="address-line1" data-testid="availability-address-input" />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm font-semibold text-ink">Apt / unit
                <input className="fin-input mt-1.5" value={unit} onChange={(e) => setUnit(e.target.value)} autoComplete="address-line2" data-testid="availability-unit-input" />
              </label>
              <label className="block text-sm font-semibold text-ink">ZIP code
                <input className="fin-input mt-1.5" value={z} onChange={(e) => setZ(e.target.value.replace(/\D/g, "").slice(0, 5))} inputMode="numeric" autoComplete="postal-code" data-testid="availability-zip-input" />
              </label>
            </div>
            {options.length > 0 && (
              <label className="block text-sm font-semibold text-ink">Provider
                <select className="fin-input mt-1.5" value={providerId || option?.providerId || ""} onChange={(e) => setProviderId(e.target.value)} data-testid="availability-provider-select">
                  {options.filter((o) => o.offer).map((o) => <option key={o.providerId} value={o.providerId}>{o.name}</option>)}
                </select>
              </label>
            )}
            <button type="submit" className="fin-btn-primary fin-btn-lg w-full" disabled={busy} data-testid="availability-submit">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Check Availability
            </button>
          </form>
          <ResultPanel result={result} />
          {current?.offer?.orderHref && current.offer.orderHref !== "#" && (
            <a href={current.offer.orderHref} className="fin-btn-secondary mt-3 w-full" data-testid="availability-order-handoff">Continue to the provider's order check</a>
          )}
          {siteConfig.addressCheckUrl && (
            <a href={`${siteConfig.addressCheckUrl}?zip=${encodeURIComponent(z)}`} className="fin-link mt-3 inline-block text-sm" data-testid="availability-existing-check-link">Use the existing address check page →</a>
          )}
          {current && (
            <div className="mt-4 rounded-md border border-line bg-mist p-4" data-testid="availability-estimate-panel">
              <p className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-dim"><BarChart3 className="h-3.5 w-3.5" aria-hidden="true" /> Geographic estimate · not a qualification</p>
              <p className="mt-1.5 text-sm text-slate">{current.name} reports {fmtPct(current.reportedCoveragePct)} reach in ZIP {zip}, advertising up to {fmtMbps(current.maxDownMbps)} down.</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
