import type { ReactNode } from 'react';

interface ResourceTileProps {
  title: string;
  description?: string;
  eyebrow?: string;
  badge?: ReactNode;
  icon?: ReactNode;
  trailing?: ReactNode;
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
  onClick,
  className = '',
  titleClassName = '',
  descriptionClassName = '',
}: ResourceTileProps) {
  const safeTitle = String(title ?? '').trim() || 'Untitled resource';
  const showEyebrowTop = !badge && Boolean(eyebrow);
  const showEyebrowMeta = Boolean(badge) && Boolean(eyebrow);

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex h-full w-full flex-col rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 text-left transition duration-200 ease-out hover:-translate-y-0.5 hover:border-[var(--border-strong)] hover:shadow-card ${className}`}
    >
      {(badge || icon || showEyebrowTop) && (
        <span className="flex w-full items-start justify-between gap-3">
          <span className="flex min-w-0 items-center gap-2">
            {badge ?? null}
            {showEyebrowTop ? (
              <span className="text-xs font-medium text-[var(--accent)]">{eyebrow}</span>
            ) : null}
          </span>
          {icon ? (
            <span className="shrink-0 text-[var(--text-muted)] transition-colors duration-150 group-hover:text-[var(--text)]">
              {icon}
            </span>
          ) : null}
        </span>
      )}
      <span className="mt-4 block w-full">
        {showEyebrowMeta ? (
          <span className="block text-xs font-medium text-[var(--text-muted)]">{eyebrow}</span>
        ) : null}
        <span
          className={`block font-display text-base font-semibold leading-6 text-[var(--text)] ${showEyebrowMeta ? 'mt-2' : ''} ${titleClassName}`}
        >
          {safeTitle}
        </span>
        {description ? (
          <span className={`mt-2 block text-sm leading-6 text-[var(--text-muted)] ${descriptionClassName}`}>
            {description}
          </span>
        ) : null}
      </span>
      {trailing ? (
        <span className="mt-auto flex w-full items-center gap-2 pt-4 text-sm font-medium text-[var(--text)] transition-colors duration-150 group-hover:text-[var(--accent)]">
          {trailing}
        </span>
      ) : null}
    </button>
  );
}
