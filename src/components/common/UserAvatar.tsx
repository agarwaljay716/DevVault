"use client";

import { useEffect, useMemo, useState } from 'react';

type AvatarUser = {
  name?: string | null;
  avatarUrl?: string | null;
  id?: string | null;
  email?: string | null;
};

const PALETTES = [
  { bg: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)', fg: '#FFFFFF' },
  { bg: 'linear-gradient(135deg, #0EA5E9 0%, #6366F1 100%)', fg: '#FFFFFF' },
  { bg: 'linear-gradient(135deg, #14B8A6 0%, #0EA5E9 100%)', fg: '#FFFFFF' },
  { bg: 'linear-gradient(135deg, #F59E0B 0%, #EF4444 100%)', fg: '#FFFFFF' },
  { bg: 'linear-gradient(135deg, #EC4899 0%, #8B5CF6 100%)', fg: '#FFFFFF' },
  { bg: 'linear-gradient(135deg, #10B981 0%, #14B8A6 100%)', fg: '#FFFFFF' },
  { bg: 'linear-gradient(135deg, #64748B 0%, #334155 100%)', fg: '#FFFFFF' },
  { bg: 'linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%)', fg: '#FFFFFF' },
];

function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  return hash;
}

export function getAvatarInitials(name?: string | null): string {
  const parts = (name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return `${parts[0].slice(0, 1)}${parts[1].slice(0, 1)}`.toUpperCase();
}

export function getAvatarPalette(seed?: string | null) {
  const key = (seed ?? '').trim() || 'devvault-user';
  return PALETTES[hashString(key) % PALETTES.length];
}

export function UserAvatar({
  name,
  avatarUrl,
  id,
  email,
  size = 36,
  className = '',
  textClassName = '',
  ring = true,
}: AvatarUser & { size?: number; className?: string; textClassName?: string; ring?: boolean }) {
  const [broken, setBroken] = useState(false);
  const safeUrl = typeof avatarUrl === 'string' && avatarUrl.startsWith('https://') ? avatarUrl : null;
  const initials = useMemo(() => getAvatarInitials(name), [name]);
  const palette = useMemo(() => getAvatarPalette(id || email || name || 'devvault-user'), [id, email, name]);

  useEffect(() => { setBroken(false); }, [safeUrl]);

  const showImage = Boolean(safeUrl) && !broken;
  const dimension = { width: size, height: size };

  if (showImage) {
    return (
      <img
        src={safeUrl as string}
        alt={name ? `${name} avatar` : 'User avatar'}
        referrerPolicy="no-referrer"
        onError={() => setBroken(true)}
        className={`shrink-0 rounded-full object-cover ${ring ? 'ring-1 ring-[var(--border)]' : ''} ${className}`}
        style={dimension}
      />
    );
  }

  return (
    <span
      aria-label={name ? `${name} avatar` : 'User avatar'}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold uppercase ${ring ? 'ring-1 ring-white/10' : ''} ${className}`}
      style={{ ...dimension, background: palette.bg, color: palette.fg }}
    >
      <span className={textClassName} style={{ fontSize: Math.max(10, Math.round(size * 0.38)), lineHeight: 1 }}>
        {initials || 'U'}
      </span>
    </span>
  );
}
