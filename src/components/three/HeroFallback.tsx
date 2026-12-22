export function HeroFallback() {
  return (
    <div
      className="relative flex h-full min-h-[320px] w-full items-center justify-center overflow-hidden"
      aria-hidden="true"
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(34,211,238,0.22),transparent_58%)]" />
      <div className="vault-orbit vault-orbit-one" />
      <div className="vault-orbit vault-orbit-two" />
      <div className="vault-orbit vault-orbit-three" />
      <div className="vault-fallback-core">
        <div className="vault-fallback-core-inner" />
      </div>
      <div className="absolute inset-0">
        {[
          { top: '16%', left: '12%', color: 'bg-[#D1D5DB]', delay: '0s' },
          { top: '26%', right: '8%', color: 'bg-indigo-400', delay: '-1.4s' },
          { bottom: '22%', left: '18%', color: 'bg-violet-400', delay: '-2.6s' },
          { bottom: '14%', right: '20%', color: 'bg-emerald-400', delay: '-0.7s' },
          { top: '48%', right: '4%', color: 'bg-amber-300', delay: '-2s' },
        ].map(({ delay, color, ...position }, index) => (
          <span
            key={index}
            className="vault-fallback-chip"
            style={{ ...position, animationDelay: delay }}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${color}`} />
            <span className="h-1 w-8 rounded-full bg-white/25" />
          </span>
        ))}
      </div>
    </div>
  );
}

