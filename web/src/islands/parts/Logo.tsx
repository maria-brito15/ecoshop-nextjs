// Name of the store with its sprout.
export default function Logo() {
  return (
    <span className="inline-flex items-center gap-2 font-[family-name:var(--font-display)] text-[1.65rem] font-extrabold tracking-[-0.02em]">
      <svg aria-hidden="true" width="26" height="26" viewBox="0 0 26 26" className="shrink-0">
        <path d="M13 24V12" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        <path d="M13 14C13 7 8 4 2 4c0 7 4 10 11 10z" fill="currentColor" />
        <path d="M13 11c0-5 4-8 11-8 0 6-4 9-11 8z" fill="var(--color-sun)" stroke="currentColor" strokeWidth="1.500" />
      </svg>
      EcoShop
    </span>
  );
}
