export function Logo({ compact = false }) {
  return (
    <span className="flex items-center gap-2.5">
      <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true" className="shrink-0" data-testid="fin-brand-pin">
        <ellipse cx="17" cy="29" rx="10.5" ry="3" fill="none" stroke="#A8F1D4" strokeWidth="1.8" />
        <path d="M17 2.5A10 10 0 0 1 24.952 18.561L17 29L9.048 18.561A10 10 0 0 1 17 2.5Z" fill="#A8F1D4" />
        <path d="M11.485 12.985A7.8 7.8 0 0 1 22.515 12.985M13.818 15.318A4.5 4.5 0 0 1 20.182 15.318" fill="none" stroke="#0B192B" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="17" cy="18.5" r="1.6" fill="#0B192B" />
      </svg>
      {!compact && (
        <span className="font-display text-[19px] font-extrabold leading-none tracking-tight text-ink">
          Find Internet <span className="text-electric">Now</span>
        </span>
      )}
    </span>
  );
}
