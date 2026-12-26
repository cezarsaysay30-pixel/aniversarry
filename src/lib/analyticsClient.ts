const SESSION_UUID_KEY = 'oywn_session_uuid';
const SESSION_START_KEY = 'oywn_session_started_at';
const SESSION_LAST_ACT_KEY = 'oywn_session_last_activity';
const DEFAULT_INACTIVITY_MS = 30 * 60 * 1000;

function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function getOrCreateSessionUuid(inactivityMs = DEFAULT_INACTIVITY_MS): {
  sessionUuid: string;
  startedAtMs: number;
} {
  const now = Date.now();
  try {
    const existingUuid = window.sessionStorage.getItem(SESSION_UUID_KEY);
    const existingStart = Number(window.sessionStorage.getItem(SESSION_START_KEY) || 0);
    const lastAct = Number(window.sessionStorage.getItem(SESSION_LAST_ACT_KEY) || 0);

    if (existingUuid && existingStart > 0 && now - lastAct < inactivityMs) {
      window.sessionStorage.setItem(SESSION_LAST_ACT_KEY, String(now));
      return { sessionUuid: existingUuid, startedAtMs: existingStart };
    }

    const freshUuid = generateUuid();
    window.sessionStorage.setItem(SESSION_UUID_KEY, freshUuid);
    window.sessionStorage.setItem(SESSION_START_KEY, String(now));
    window.sessionStorage.setItem(SESSION_LAST_ACT_KEY, String(now));
    return { sessionUuid: freshUuid, startedAtMs: now };
  } catch {
    return { sessionUuid: generateUuid(), startedAtMs: now };
  }
}

export function touchSessionActivity(): void {
  try {
    window.sessionStorage.setItem(SESSION_LAST_ACT_KEY, String(Date.now()));
  } catch {
    // ignore storage errors
  }
}

export interface SessionStartResponse {
  ok?: boolean;
  persisted?: boolean;
  resumed?: boolean;
  visitor?: {
    identification_status?: string;
    instagram_username?: string | null;
    consent_choice?: string;
  };
}

export async function startOrResumeSession(
  visitorUuid: string,
  sessionUuid: string
): Promise<SessionStartResponse | null> {
  try {
    const res = await fetch('/api/sessions/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        visitor_uuid: visitorUuid,
        session_uuid: sessionUuid,
      }),
    });
    if (!res.ok) return null;
    return (await res.json()) as SessionStartResponse;
  } catch {
    return null;
  }
}

export function endSessionBeacon(
  sessionUuid: string,
  durationSeconds: number
): void {
  const payload = JSON.stringify({
    session_uuid: sessionUuid,
    duration_seconds: Math.max(0, Math.round(durationSeconds)),
  });

  try {
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([payload], { type: 'application/json' });
      navigator.sendBeacon('/api/sessions/end', blob);
      return;
    }
  } catch {
    // fallback below
  }

  fetch('/api/sessions/end', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: payload,
    keepalive: true,
  }).catch(() => {});
}

export function trackVisitorEvent(
  visitorUuid: string,
  sessionUuid: string,
  eventType: string,
  metadata: Record<string, string | number | boolean | null> = {}
): void {
  touchSessionActivity();
  fetch('/api/events', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      visitor_uuid: visitorUuid,
      session_uuid: sessionUuid,
      event_type: eventType,
      event_metadata: metadata,
    }),
    keepalive: true,
  }).catch(() => {});
}
