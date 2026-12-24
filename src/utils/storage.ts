import { SkillLevel, UserVaultData } from '@/types/devvault';

const KEYS = {
  GUEST_DATA: 'devvault_guest_data_v1',
  THEME: 'devvault_theme_v1',
  RECENTLY_VIEWED: 'devvault_recent_v1',
  PENDING_SYNC_PREFIX: 'devvault_pending_sync_v1_',
  PENDING_OAUTH_VAULT: 'devvault_pending_oauth_vault_v1',
  SKILL_LEVEL: 'devvault_skill_level_v1',
  BOOK_PROGRESS: 'devvault_book_progress_v1',
};

function clearLegacyLocalAccounts(): void {
  const cleanupMarker = 'devvault_legacy_auth_cleanup_v1';
  try {
    if (localStorage.getItem(cleanupMarker) === 'done') return;
    for (let index = localStorage.length - 1; index >= 0; index -= 1) {
      const key = localStorage.key(index);
      if (
        key === 'devvault_users_v1' ||
        key === 'devvault_session_user_id_v1' ||
        key?.startsWith('devvault_user_data_v1_')
      ) {
        localStorage.removeItem(key);
      }
    }
    localStorage.setItem(cleanupMarker, 'done');
  } catch {
    // Leave storage untouched when browser storage is unavailable.
  }
}

export function formatLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadTheme(): 'light' | 'dark' | 'system' {
  const saved = readJson<string>(KEYS.THEME, 'system');
  if (saved === 'dark' || saved === 'light' || saved === 'system') return saved;
  return 'system';
}

export function saveTheme(theme: 'light' | 'dark' | 'system'): void {
  writeJson(KEYS.THEME, theme);
}

export function loadSkillLevel(): SkillLevel {
  const saved = readJson<string>(KEYS.SKILL_LEVEL, 'Not sure yet');
  return saved === 'Beginner' || saved === 'Intermediate' || saved === 'Advanced'
    ? saved
    : 'Not sure yet';
}

export function saveSkillLevel(level: SkillLevel): void {
  writeJson(KEYS.SKILL_LEVEL, level);
}

export function loadRecentlyViewed(): string[] {
  return readJson<string[]>(KEYS.RECENTLY_VIEWED, []);
}

export function saveRecentlyViewed(ids: string[]): void {
  writeJson(KEYS.RECENTLY_VIEWED, ids.slice(0, 6));
}

export function createDefaultGuestData(): UserVaultData {
  const todayKey = formatLocalDateKey();
  return {
    savedIds: ['res-roadmap-sh', 'res-react-docs', 'res-hoppscotch'],
    completedStages: ['ts-1'],
    activityLog: { [todayKey]: 1 },
  };
}

export function loadVaultData(): UserVaultData {
  clearLegacyLocalAccounts();
  const existing = readJson<UserVaultData | null>(KEYS.GUEST_DATA, null);
  if (existing) return existing;
  const seeded = createDefaultGuestData();
  writeJson(KEYS.GUEST_DATA, seeded);
  return seeded;
}

export function saveVaultData(data: UserVaultData): void {
  writeJson(KEYS.GUEST_DATA, data);
}

export function savePendingVaultSync(email: string, data: UserVaultData): void {
  writeJson(`${KEYS.PENDING_SYNC_PREFIX}${encodeURIComponent(email.trim().toLowerCase())}`, data);
}

export function loadPendingVaultSync(email: string): UserVaultData | null {
  return readJson<UserVaultData | null>(
    `${KEYS.PENDING_SYNC_PREFIX}${encodeURIComponent(email.trim().toLowerCase())}`,
    null
  );
}

export function clearPendingVaultSync(email: string): void {
  try {
    localStorage.removeItem(
      `${KEYS.PENDING_SYNC_PREFIX}${encodeURIComponent(email.trim().toLowerCase())}`
    );
  } catch {
    // Ignore unavailable browser storage.
  }
}

export function savePendingOAuthVault(data: UserVaultData): void {
  writeJson(KEYS.PENDING_OAUTH_VAULT, data);
}

export function loadPendingOAuthVault(): UserVaultData | null {
  return readJson<UserVaultData | null>(KEYS.PENDING_OAUTH_VAULT, null);
}

export function clearPendingOAuthVault(): void {
  try {
    localStorage.removeItem(KEYS.PENDING_OAUTH_VAULT);
  } catch {
    // Ignore unavailable browser storage.
  }
}

export type LocalBookProgress = Record<string, 'NOT_STARTED' | 'CURRENTLY_READING' | 'COMPLETED'>;

export function loadLocalBookProgress(): LocalBookProgress {
  return readJson<LocalBookProgress>(KEYS.BOOK_PROGRESS, {});
}

export function saveLocalBookProgress(progress: LocalBookProgress): void {
  writeJson(KEYS.BOOK_PROGRESS, progress);
}
