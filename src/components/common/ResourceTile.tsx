import type { ReactNode } from 'react';

interface ResourceTileProps {
  title: string;
  description?: string;
  badge?: ReactNode;
  icon?: ReactNode;
  onClick?: () => void;
  className?: string;
  titleClassName?: string;
  descriptionClassName?: string;
}

export function ResourceTile({
  title,
  description,
  badge,
  icon,
  onClick,
  className = '',
  titleClassName = '',
  descriptionClassName = '',
}: ResourceTileProps) {
  const safeTitle = String(title ?? '').trim() || 'Untitled resource';
  return (
    <button type="button" onClick={onClick} className={className}>
      {(badge || icon) && (
        <div className="flex items-center justify-between gap-3">
          <div>{badge}</div>
          <div>{icon}</div>
        </div>
      )}
      <p className={titleClassName}>{safeTitle}</p>
      {description ? <p className={descriptionClassName}>{description}</p> : null}
    </button>
  );
}
