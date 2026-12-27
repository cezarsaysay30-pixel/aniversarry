import crypto from 'node:crypto';
import type { VercelRequest } from '@vercel/node';
import { getSupabaseAdmin } from './supabase.js';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_REGEX.test(value);
}

export function sanitizeString(value: unknown, maxLength = 200): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLength);
}

export function sanitizeMetadata(
  value: unknown
): Record<string, string | number | boolean | null> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const result: Record<string, string | number | boolean | null> = {};
  const entries = Object.entries(value as Record<string, unknown>).slice(0, 20);
  for (const [k, v] of entries) {
    const key = sanitizeString(k, 64);
    if (!key) continue;
    if (typeof v === 'string') result[key] = sanitizeString(v, 300);
    else if (typeof v === 'number' && Number.isFinite(v)) result[key] = v;
    else if (typeof v === 'boolean') result[key] = v;
    else if (v === null) result[key] = null;
  }
  return result;
}

/**
 * Lightweight in-memory sliding-window rate limiter per serverless instance.
 */
const rateBuckets = new Map<string, number[]>();

export function checkRateLimit(
  req: VercelRequest,
  bucketName: string,
  maxRequests = 60,
  windowMs = 60_000
): boolean {
  const forwarded = req.headers['x-forwarded-for'];
  const ip = Array.isArray(forwarded)
    ? forwarded[0]
    : typeof forwarded === 'string'
      ? forwarded.split(',')[0].trim()
      : 'unknown';

  const key = `${bucketName}:${ip}`;
  const now = Date.now();
  const timestamps = (rateBuckets.get(key) ?? []).filter(
    (ts) => now - ts < windowMs
  );

  if (timestamps.length >= maxRequests) {
    rateBuckets.set(key, timestamps);
    return false;
  }

  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  return true;
}

/**
 * AES-256-GCM encryption for server-side Instagram access token storage.
 */
export function encryptToken(plainText: string): string | null {
  const hexKey = process.env.TOKEN_ENCRYPTION_KEY;
  if (!hexKey || hexKey.length !== 64) return null;

  const key = Buffer.from(hexKey, 'hex');
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plainText, 'utf8'),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptToken(payload: string): string | null {
  const hexKey = process.env.TOKEN_ENCRYPTION_KEY;
  if (!hexKey || hexKey.length !== 64) return null;

  const parts = payload.split(':');
  if (parts.length !== 3) return null;

  try {
    const key = Buffer.from(hexKey, 'hex');
    const iv = Buffer.from(parts[0], 'hex');
    const tag = Buffer.from(parts[1], 'hex');
    const encrypted = Buffer.from(parts[2], 'hex');
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ]).toString('utf8');
  } catch {
    return null;
  }
}

export interface AdminUser {
  id: string;
  email: string;
}

/**
 * Verifies Supabase Auth Bearer JWT and ensures user email is in ADMIN_EMAILS allowlist.
 */
export async function requireAdmin(
  req: VercelRequest
): Promise<AdminUser | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;

  const token = authHeader.slice(7).trim();
  if (!token) return null;

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user?.email) return null;

  const allowlist = (process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  if (allowlist.length > 0 && !allowlist.includes(data.user.email.toLowerCase())) {
    return null;
  }

  return {
    id: data.user.id,
    email: data.user.email,
  };
}
