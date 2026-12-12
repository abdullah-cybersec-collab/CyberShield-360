import { auth } from './firebase';
import type { CryptoStatus, EncryptedEnvelope } from '../types';

async function getAuthHeader(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('User must be signed in to perform cryptographic operations.');
  }
  const token = await user.getIdToken();
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
}

export async function fetchCryptoStatus(): Promise<CryptoStatus> {
  const headers = await getAuthHeader();
  const res = await fetch('/api/crypto/status', { headers });
  if (!res.ok) {
    throw new Error('Failed to fetch encryption engine status.');
  }
  return (await res.json()) as CryptoStatus;
}

export async function encryptFieldsWithServer(
  fields: Record<string, string>
): Promise<Record<string, EncryptedEnvelope>> {
  const headers = await getAuthHeader();
  const res = await fetch('/api/crypto/encrypt', {
    method: 'POST',
    headers,
    body: JSON.stringify({ fields }),
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error || 'Server AES-256-GCM encryption failed.');
  }
  const payload = (await res.json()) as { encrypted: Record<string, EncryptedEnvelope> };
  return payload.encrypted;
}

export async function decryptItemsWithServer(
  items: Array<{ id: string; fields: Record<string, EncryptedEnvelope> }>
): Promise<Record<string, { ok: boolean; decrypted?: Record<string, string>; error?: string }>> {
  if (items.length === 0) return {};
  const headers = await getAuthHeader();
  const res = await fetch('/api/crypto/decrypt', {
    method: 'POST',
    headers,
    body: JSON.stringify({ items }),
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error || 'Server AES-256-GCM decryption failed.');
  }
  const payload = (await res.json()) as {
    results: Array<{ id: string; ok: boolean; decrypted?: Record<string, string>; error?: string }>;
  };
  const map: Record<string, { ok: boolean; decrypted?: Record<string, string>; error?: string }> = {};
  for (const r of payload.results) {
    map[r.id] = { ok: r.ok, decrypted: r.decrypted, error: r.error };
  }
  return map;
}

export function evaluatePasswordStrength(password: string): number {
  let score = 0;
  if (!password) return 0;
  if (password.length >= 8) score += 20;
  if (password.length >= 12) score += 20;
  if (/[A-Z]/.test(password)) score += 20;
  if (/[a-z]/.test(password)) score += 15;
  if (/[0-9]/.test(password)) score += 12;
  if (/[^A-Za-z0-9]/.test(password)) score += 13;
  return Math.min(100, score);
}

function secureRandomInt(max: number): number {
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(1);
  let val = 0;
  do {
    crypto.getRandomValues(buf);
    val = buf[0];
  } while (val >= limit);
  return val % max;
}

export function generateSecurePassword(options: {
  length: number;
  upper: boolean;
  lower: boolean;
  numbers: boolean;
  symbols: boolean;
}): string {
  const sets: string[] = [];
  if (options.upper) sets.push('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
  if (options.lower) sets.push('abcdefghijklmnopqrstuvwxyz');
  if (options.numbers) sets.push('0123456789');
  if (options.symbols) sets.push('!@#$%^&*()_+-=[]{}|;:,.<>?');
  if (sets.length === 0) sets.push('abcdefghijklmnopqrstuvwxyz0123456789');

  const all = sets.join('');
  const out = sets.slice(0, options.length).map((s) => s[secureRandomInt(s.length)]);
  while (out.length < options.length) {
    out.push(all[secureRandomInt(all.length)]);
  }
  for (let i = out.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out.join('');
}

const B32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function generateTotpSecret(): string {
  const bytes = new Uint8Array(20);
  crypto.getRandomValues(bytes);
  let bits = '';
  let out = '';
  for (const b of bytes) bits += b.toString(2).padStart(8, '0');
  for (let i = 0; i < bits.length; i += 5) {
    out += B32_ALPHABET[parseInt(bits.slice(i, i + 5).padEnd(5, '0'), 2)];
  }
  return out;
}

function base32Decode(secret: string): Uint8Array {
  let bits = '';
  for (const c of secret.replace(/=+$/, '').toUpperCase()) {
    const idx = B32_ALPHABET.indexOf(c);
    if (idx >= 0) bits += idx.toString(2).padStart(5, '0');
  }
  const out: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    out.push(parseInt(bits.slice(i, i + 8), 2));
  }
  return new Uint8Array(out);
}

async function hotpCode(secret: string, counter: number): Promise<string> {
  const rawKey = base32Decode(secret);
  const key = await crypto.subtle.importKey(
    'raw',
    rawKey.buffer as ArrayBuffer,
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign']
  );
  const buf = new ArrayBuffer(8);
  new DataView(buf).setBigUint64(0, BigInt(counter));
  const hmac = new Uint8Array(await crypto.subtle.sign('HMAC', key, buf));
  const offset = hmac[19] & 15;
  const bin =
    ((hmac[offset] & 0x7f) << 24) |
    (hmac[offset + 1] << 16) |
    (hmac[offset + 2] << 8) |
    hmac[offset + 3];
  return String(bin % 1000000).padStart(6, '0');
}

export async function verifyTotpCode(secret: string, code: string): Promise<boolean> {
  if (!/^\d{6}$/.test(code)) return false;
  const step = Math.floor(Date.now() / 30000);
  for (const delta of [0, -1, 1]) {
    if ((await hotpCode(secret, step + delta)) === code) {
      return true;
    }
  }
  return false;
}
