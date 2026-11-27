export function Logo({ compact = false }) {
  return (
    <span className="flex items-center gap-2.5">
      <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
        <rect width="34" height="34" rx="8" fill="#0B1634" />
        <circle cx="17" cy="17" r="10.5" fill="none" stroke="#06B6D4" strokeWidth="2" strokeDasharray="3 3" />
        <circle cx="17" cy="17" r="5.5" fill="none" stroke="#2563EB" strokeWidth="2.5" />
        <circle cx="17" cy="17" r="2.2" fill="#F97316" />
      </svg>
      {!compact && (
        <span className="font-display text-[19px] font-extrabold leading-none tracking-tight text-ink">
          Find Internet <span className="text-electric">Now</span>
        </span>
      )}
    </span>
  );
}
