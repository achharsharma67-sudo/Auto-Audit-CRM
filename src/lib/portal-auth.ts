export type CallingRole = 'admin' | 'A' | 'B' | 'C';

export const AUDIT_COOKIE_NAME = 'vgds_audit_session';
export const CALLING_COOKIE_NAME = 'vgds_calling_session';
export const SESSION_TTL_SECONDS = 12 * 60 * 60; // 12 hours

export interface SessionPayload {
  portal: 'audit' | 'calling';
  role?: CallingRole;
  exp: number;
}

function getSessionSecret(): string | null {
  const secret = process.env.SESSION_SECRET?.trim();
  return secret && secret.length >= 16 ? secret : null;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(str: string): Uint8Array | null {
  try {
    const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  return crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export async function signSessionToken(
  payload: Omit<SessionPayload, 'exp'>,
  ttlSeconds = SESSION_TTL_SECONDS
): Promise<string | null> {
  const secret = getSessionSecret();
  if (!secret) return null;

  const fullPayload: SessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const dataBytes = new TextEncoder().encode(JSON.stringify(fullPayload));
  const dataB64 = toBase64Url(dataBytes);

  const key = await importHmacKey(secret);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(dataB64));
  const sigB64 = toBase64Url(new Uint8Array(sig));
  return `${dataB64}.${sigB64}`;
}

export async function verifySessionToken(
  token: string | undefined | null,
  expectedPortal: 'audit' | 'calling'
): Promise<SessionPayload | null> {
  if (!token) return null;
  const secret = getSessionSecret();
  if (!secret) return null;

  const dot = token.indexOf('.');
  if (dot <= 0) return null;
  const dataB64 = token.slice(0, dot);
  const sigB64 = token.slice(dot + 1);
  const sigBytes = fromBase64Url(sigB64);
  if (!sigBytes) return null;

  try {
    const key = await importHmacKey(secret);
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      new Uint8Array(sigBytes).buffer,
      new TextEncoder().encode(dataB64)
    );
    if (!valid) return null;

    const payloadBytes = fromBase64Url(dataB64);
    if (!payloadBytes) return null;
    const parsed = JSON.parse(new TextDecoder().decode(payloadBytes)) as SessionPayload;
    if (parsed.portal !== expectedPortal) return null;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) return null;
    if (
      expectedPortal === 'calling' &&
      parsed.role !== 'admin' &&
      parsed.role !== 'A' &&
      parsed.role !== 'B' &&
      parsed.role !== 'C'
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function isHttpsRequest(headers: Headers, protocol?: string): boolean {
  const proto = headers.get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase();
  if (proto === 'https') return true;
  if (proto === 'http') return false;
  return protocol === 'https:';
}
