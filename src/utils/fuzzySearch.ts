import { DevResource } from '../types/devvault';

const SYNONYMS: Record<string, string[]> = {
  js: ['javascript', 'ecmascript', 'es6'],
  ts: ['typescript'],
  cpp: ['c++', 'cplusplus'],
  csharp: ['c#', 'c sharp'],
  fsharp: ['f#', 'f sharp'],
  golang: ['go', 'golang'],
  py: ['python', 'fastapi', 'pytorch'],
  k8s: ['kubernetes', 'docker', 'devops'],
  ai: ['llm', 'pytorch', 'transformers', 'ml', 'agents'],
  ml: ['machine learning', 'deep learning', 'pytorch'],
  db: ['database', 'sql', 'postgres', 'supabase'],
  fe: ['frontend', 'react', 'css', 'ui'],
  be: ['backend', 'api', 'node', 'go', 'rust'],
  book: ['handbook', 'books', 'textbook', 'notes'],
  note: ['notes', 'handbook', 'cheat', 'study'],
};

function isSubsequence(needle: string, haystack: string): boolean {
  if (needle.length < 3) return false;
  let i = 0;
  for (let j = 0; j < haystack.length && i < needle.length; j++) {
    if (needle[i] === haystack[j]) i++;
  }
  return i === needle.length;
}

export function matchesForgivingQuery(resource: DevResource, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;

  const haystack = [
    resource.title,
    resource.subtitle,
    resource.description,
    resource.language,
    resource.format,
    resource.badge,
    ...resource.tags,
  ]
    .join(' ')
    .toLowerCase();

  const tokens = q.split(/\s+/).filter(Boolean);

  return tokens.every((token) => {
    if (haystack.includes(token)) return true;

    const expanded = SYNONYMS[token];
    if (expanded && expanded.some((syn) => haystack.includes(syn))) {
      return true;
    }

    // Forgiving subsequence match for slight typos on longer words
    if (token.length >= 4) {
      const words = haystack.split(/[^a-z0-9]+/);
      if (words.some((w) => Math.abs(w.length - token.length) <= 2 && isSubsequence(token, w))) {
        return true;
      }
    }

    return false;
  });
}
