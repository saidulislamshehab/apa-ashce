const BANNED_TERMS = [
  'admin',
  'fuck',
  'shit',
  'bitch',
  'asshole',
  'bastard',
  'nigger',
  'chud',
  'magi',
  'harami',
  'baler',
];

export function sanitizeUsername(raw: string): { ok: boolean; username: string; error?: string } {
  const cleaned = raw.trim().replace(/\s+/g, ' ').replace(/[^\p{L}\p{N}_\- ]/gu, '');
  if (cleaned.length < 2 || cleaned.length > 20) {
    return { ok: false, username: cleaned, error: 'Username must be between 2 and 20 characters.' };
  }
  const lower = cleaned.toLowerCase();
  if (BANNED_TERMS.some((term) => lower.includes(term))) {
    return { ok: false, username: cleaned, error: 'Username contains disallowed words.' };
  }
  return { ok: true, username: cleaned };
}
