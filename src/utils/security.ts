const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;

type FileSignature = {
  mime: string;
  bytes: number[];
};

const ALLOWED_SIGNATURES: FileSignature[] = [
  { mime: 'application/pdf', bytes: [0x25, 0x50, 0x44, 0x46] },
  { mime: 'image/png', bytes: [0x89, 0x50, 0x4e, 0x47] },
  { mime: 'image/jpeg', bytes: [0xff, 0xd8, 0xff] },
  { mime: 'image/webp', bytes: [0x52, 0x49, 0x46, 0x46] },
  { mime: 'application/zip', bytes: [0x50, 0x4b, 0x03, 0x04] },
];

export const MAX_RESOURCE_TEXT_LENGTH = 2000;

export function normalizeText(value: string, maxLength = MAX_RESOURCE_TEXT_LENGTH) {
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLength);
}

export function safeExternalUrl(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return '';
  try {
    const url = new URL(trimmed);
    return url.protocol === 'https:' ? url.toString() : '';
  } catch {
    return '';
  }
}

export async function validateUpload(file: File | null) {
  if (!file) return;
  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
    throw new Error('Files must be non-empty and no larger than 20 MB.');
  }
  const signature = ALLOWED_SIGNATURES.find((candidate) => candidate.mime === file.type);
  if (file.type === 'text/plain' || file.type === 'text/markdown') {
    const sample = new Uint8Array(await file.slice(0, 4096).arrayBuffer());
    if (sample.includes(0)) throw new Error('Text uploads cannot contain binary data.');
    return;
  }
  if (!signature) throw new Error('Only PDF, Markdown/text, PNG, JPEG, WebP, and ZIP files are allowed.');
  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const matches = signature.bytes.every((byte, index) => header[index] === byte);
  const isWebp = signature.mime === 'image/webp' &&
    header[8] === 0x57 && header[9] === 0x45 && header[10] === 0x42 && header[11] === 0x50;
  if (!matches || (signature.mime === 'image/webp' && !isWebp)) {
    throw new Error('The file contents do not match the declared file type.');
  }
}

export function createSafeStoragePath(recordId: string, file: File) {
  const safeId = recordId.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120);
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-').slice(-120);
  return `${safeId}/${crypto.randomUUID()}-${safeName}`;
}

export function enforceLoginCooldown() {
  const key = 'devvault_login_cooldown_until';
  const now = Date.now();
  const until = Number(sessionStorage.getItem(key) ?? 0);
  if (until > now) return Math.ceil((until - now) / 1000);
  sessionStorage.setItem(key, String(now + 1500));
  return 0;
}
