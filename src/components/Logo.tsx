export default function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="relative grid h-8 w-8 place-items-center">
        <span className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,.95)_0%,rgba(101,207,255,.65)_22%,rgba(146,119,255,.25)_55%,transparent_72%)] animate-pulse-glow" />
        <svg viewBox="0 0 32 32" className="relative h-8 w-8" aria-hidden>
          <path d="M16 2v28M2 16h28" stroke="#F5F3FF" strokeOpacity=".75" strokeWidth=".9" />
          <path d="M9 9l14 14M23 9 9 23" stroke="#65CFFF" strokeOpacity=".35" strokeWidth=".7" />
          <circle cx="16" cy="16" r="2.6" fill="#fff" />
        </svg>
      </span>
      {!compact && <span className="font-display text-[15px] font-semibold tracking-[0.42em] text-starlight">STELLAR</span>}
    </span>
  )
}
