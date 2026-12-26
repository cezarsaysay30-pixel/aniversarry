const VISITOR_UUID_KEY = 'oywn_visitor_uuid';
const CONSENT_STATE_KEY = 'oywn_consent_choice';
const IG_USERNAME_KEY = 'oywn_ig_username';

export type StoredConsentChoice = 'accepted' | 'declined' | null;

function generateUuidV4(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // Cryptographic fallback using getRandomValues
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function getOrCreateVisitorUuid(): string {
  try {
    const existing = window.localStorage.getItem(VISITOR_UUID_KEY);
    if (existing) return existing;
    const created = generateUuidV4();
    window.localStorage.setItem(VISITOR_UUID_KEY, created);
    return created;
  } catch {
    return generateUuidV4();
  }
}

export function getStoredConsent(): StoredConsentChoice {
  try {
    const val = window.localStorage.getItem(CONSENT_STATE_KEY);
    if (val === 'accepted' || val === 'declined') return val;
    return null;
  } catch {
    return null;
  }
}

export function setStoredConsent(choice: 'accepted' | 'declined'): void {
  try {
    window.localStorage.setItem(CONSENT_STATE_KEY, choice);
  } catch {
    // ignore storage errors
  }
}

export function getStoredInstagramUsername(): string | null {
  try {
    return window.localStorage.getItem(IG_USERNAME_KEY);
  } catch {
    return null;
  }
}

export function setStoredInstagramUsername(username: string | null): void {
  try {
    if (username) {
      window.localStorage.setItem(IG_USERNAME_KEY, username);
    } else {
      window.localStorage.removeItem(IG_USERNAME_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function clearInstagramIdentity(): void {
  setStoredInstagramUsername(null);
  setStoredConsent('declined');
}
