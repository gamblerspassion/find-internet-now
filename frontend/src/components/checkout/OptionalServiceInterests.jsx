/** Two opt-in interests on the existing internet checkout confirmation step. */
export const emptyAdditionalServices = () => ({
  mobile: { interested: false },
  security: { interested: false },
});

export default function OptionalServiceInterests({ value, onChange }) {
  const setInterested = (type, interested) => onChange(prev => ({
    ...prev,
    [type]: { interested },
  }));

  return <fieldset className="rounded-lg border border-line bg-white px-4 py-3" data-testid="optional-services">
    <legend className="px-1 text-sm font-bold text-ink">Also interested in? <span className="font-normal text-slate">(optional)</span></legend>
    <div className="space-y-0">
      <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-1 py-1 text-sm text-ink">
        <input type="checkbox" checked={value.mobile.interested} onChange={e => setInterested("mobile", e.target.checked)} className="h-5 w-5 shrink-0 accent-blue-600" data-testid="extra-mobile-toggle" />
        <span>Wireless phone plans <span className="text-slate">(AT&amp;T or Verizon)</span></span>
      </label>
      <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-1 py-1 text-sm text-ink">
        <input type="checkbox" checked={value.security.interested} onChange={e => setInterested("security", e.target.checked)} className="h-5 w-5 shrink-0 accent-blue-600" data-testid="extra-security-toggle" />
        <span>Home security <span className="text-slate">(ADT or Guardian Protection)</span></span>
      </label>
    </div>
  </fieldset>;
}
