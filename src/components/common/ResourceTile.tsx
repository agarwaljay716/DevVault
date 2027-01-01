import { PointerEvent, ReactNode } from 'react';

interface ResourceTileProps {
  title: string;
  description?: string;
  eyebrow?: string;
  badge?: ReactNode;
  icon?: ReactNode;
  trailing?: ReactNode;
  coverImageUrl?: string;
  onClick?: () => void;
  className?: string;
  titleClassName?: string;
  descriptionClassName?: string;
}

export function ResourceTile({
  title,
  description,
  eyebrow,
  badge,
  icon,
  trailing,
  coverImageUrl,
  onClick,
  className = '',
  titleClassName = '',
  descriptionClassName = '',
}: ResourceTileProps) {
  const safeTitle = String(title ?? '').trim() || 'Untitled resource';
  const showEyebrowTop = !badge && Boolean(eyebrow);
  const showEyebrowMeta = Boolean(badge) && Boolean(eyebrow);

  // Cursor-tracked spotlight (consumed by .dv-spotlight::after). Mouse only.
  const handlePointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType !== 'mouse') return;
    const el = event.currentTarget;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${((event.clientX - rect.left) / rect.width) * 100}%`);
    el.style.setProperty('--my', `${((event.clientY - rect.top) / rect.height) * 100}%`);
  };

  return (
    <button
      type="button"
      onClick={onClick}
      onPointerMove={handlePointerMove}
      className={`dv-metal dv-card-3d dv-spotlight group flex h-full w-full flex-col overflow-hidden rounded-2xl border border-[var(--border)] text-left ${className}`}
    >
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-[var(--dv-accent-edge)] to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
      {coverImageUrl ? (
        <span className="relative block h-40 w-full overflow-hidden bg-[var(--surface-2)]">
          <img src={coverImageUrl} alt={`Cover of ${String(title ?? '').trim() || 'resource'}`} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06]" />
          <span className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.02)_0%,rgba(0,0,0,0.18)_100%)]" />
          <span aria-hidden="true" className="absolute inset-0 -translate-x-[130%] bg-[linear-gradient(105deg,transparent_35%,rgba(255,255,255,0.35)_50%,transparent_65%)] transition-transform duration-700 ease-out group-hover:translate-x-[130%]" />
        </span>
      ) : null}
      <span className="flex flex-1 flex-col p-5">
        {(badge || icon || showEyebrowTop) && (
          <span className="flex w-full items-start justify-between gap-3">
            <span className="flex min-w-0 items-center gap-2">
              {badge ? <span className="dv-pop inline-flex shrink-0">{badge}</span> : null}
              {showEyebrowTop ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--accent)]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)] shadow-[0_0_8px_var(--dv-accent-glow)] transition-transform duration-300 group-hover:scale-150" aria-hidden="true" />
                  {eyebrow}
                </span>
              ) : null}
            </span>
            {icon ? (
              <span className="dv-pop shrink-0 text-[var(--text-muted)] transition-colors duration-150 group-hover:text-[var(--accent)]">
                {icon}
              </span>
            ) : null}
          </span>
        )}
        <span className="mt-4 block w-full">
          {showEyebrowMeta ? (
            <span className="block text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">{eyebrow}</span>
          ) : null}
          <span
            className={`block font-display text-[1.0625rem] font-semibold leading-snug tracking-[-0.01em] text-[var(--text)] transition-colors duration-200 group-hover:text-[var(--accent)] ${showEyebrowMeta ? 'mt-2' : ''} ${titleClassName}`}
          >
            {safeTitle}
          </span>
          {description ? (
            <span className={`mt-2 block text-[0.9375rem] leading-relaxed text-[var(--text-muted)] ${descriptionClassName}`}>
              {description}
            </span>
          ) : null}
        </span>
        {trailing ? (
          <span className="mt-auto flex w-full items-center gap-2 pt-4 text-sm font-semibold text-[var(--text)] transition-colors duration-150 group-hover:text-[var(--accent)]">
            {trailing}
          </span>
        ) : null}
      </span>
    </button>
  );
}
