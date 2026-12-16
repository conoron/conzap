export interface PasswordEntry {
  id: string;
  label: string;
  username: string;
  password: string;
  url: string;
  notes: string;
  createdAt: number;
  updatedAt: number;
}

interface EncryptedVaultEnvelope {
  version: 1;
  iterations: number;
  salt: string; // base64
  iv: string; // base64
  ciphertext: string; // base64
  updatedAt: number;
}

const VAULT_STORAGE_KEY = 'conza_encrypted_vault_v1';
const PBKDF2_ITERATIONS = 250_000;

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

export function isWebCryptoAvailable(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.crypto !== 'undefined' &&
    typeof window.crypto.subtle !== 'undefined'
  );
}

export function hasStoredVault(): boolean {
  try {
    return Boolean(localStorage.getItem(VAULT_STORAGE_KEY));
  } catch {
    return false;
  }
}

export function deleteStoredVault(): void {
  try {
    localStorage.removeItem(VAULT_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

async function deriveAesKey(
  masterPassword: string,
  salt: Uint8Array,
  iterations: number
): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    enc.encode(masterPassword),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  return window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: toArrayBuffer(salt),
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function createVaultWithMasterPassword(
  masterPassword: string
): Promise<CryptoKey> {
  const salt = window.crypto.getRandomValues(new Uint8Array(16));
  const key = await deriveAesKey(masterPassword, salt, PBKDF2_ITERATIONS);
  await saveEncryptedVault([], key, salt, PBKDF2_ITERATIONS);
  return key;
}

export async function unlockVaultWithMasterPassword(
  masterPassword: string
): Promise<{ key: CryptoKey; entries: PasswordEntry[]; salt: Uint8Array; iterations: number }> {
  const raw = localStorage.getItem(VAULT_STORAGE_KEY);
  if (!raw) {
    throw new Error('VAULT_MISSING');
  }

  let envelope: EncryptedVaultEnvelope;
  try {
    envelope = JSON.parse(raw) as EncryptedVaultEnvelope;
  } catch {
    throw new Error('VAULT_CORRUPTED');
  }

  if (
    !envelope ||
    envelope.version !== 1 ||
    !envelope.salt ||
    !envelope.iv ||
    !envelope.ciphertext
  ) {
    throw new Error('VAULT_CORRUPTED');
  }

  const salt = base64ToBytes(envelope.salt);
  const iv = base64ToBytes(envelope.iv);
  const ciphertext = base64ToBytes(envelope.ciphertext);
  const iterations = envelope.iterations || PBKDF2_ITERATIONS;

  const key = await deriveAesKey(masterPassword, salt, iterations);

  try {
    const plaintextBuffer = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: toArrayBuffer(iv) },
      key,
      toArrayBuffer(ciphertext)
    );
    const dec = new TextDecoder();
    const parsed = JSON.parse(dec.decode(plaintextBuffer)) as {
      entries: PasswordEntry[];
    };
    const entries = Array.isArray(parsed.entries) ? parsed.entries : [];
    return { key, entries, salt, iterations };
  } catch {
    throw new Error('INVALID_PASSWORD');
  }
}

export async function saveEncryptedVault(
  entries: PasswordEntry[],
  key: CryptoKey,
  salt?: Uint8Array,
  iterations = PBKDF2_ITERATIONS
): Promise<void> {
  let effectiveSalt = salt;
  let effectiveIterations = iterations;

  if (!effectiveSalt) {
    const raw = localStorage.getItem(VAULT_STORAGE_KEY);
    if (raw) {
      const existing = JSON.parse(raw) as EncryptedVaultEnvelope;
      effectiveSalt = base64ToBytes(existing.salt);
      effectiveIterations = existing.iterations || PBKDF2_ITERATIONS;
    } else {
      effectiveSalt = window.crypto.getRandomValues(new Uint8Array(16));
    }
  }

  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const enc = new TextEncoder();
  const payloadBytes = enc.encode(JSON.stringify({ entries }));

  const encrypted = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(iv) },
    key,
    payloadBytes
  );

  const envelope: EncryptedVaultEnvelope = {
    version: 1,
    iterations: effectiveIterations,
    salt: bytesToBase64(effectiveSalt),
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(encrypted)),
    updatedAt: Date.now(),
  };

  localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(envelope));
}

export async function rekeyVaultMasterPassword(
  currentPassword: string,
  newPassword: string
): Promise<{ key: CryptoKey; entries: PasswordEntry[] }> {
  const unlocked = await unlockVaultWithMasterPassword(currentPassword);
  const newSalt = window.crypto.getRandomValues(new Uint8Array(16));
  const newKey = await deriveAesKey(newPassword, newSalt, PBKDF2_ITERATIONS);
  await saveEncryptedVault(unlocked.entries, newKey, newSalt, PBKDF2_ITERATIONS);
  return { key: newKey, entries: unlocked.entries };
}

/** Generates a cryptographically random password using unbiased rejection sampling */
export function generateStrongPassword(length = 18): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%^&*()-_=+[]{}';
  const all = upper + lower + digits + symbols;

  const pickChar = (charset: string): string => {
    const maxValid = Math.floor(256 / charset.length) * charset.length;
    const buf = new Uint8Array(1);
    while (true) {
      window.crypto.getRandomValues(buf);
      if (buf[0] < maxValid) {
        return charset[buf[0] % charset.length];
      }
    }
  };

  const chars: string[] = [
    pickChar(upper),
    pickChar(lower),
    pickChar(digits),
    pickChar(symbols),
  ];

  while (chars.length < length) {
    chars.push(pickChar(all));
  }

  // Fisher-Yates shuffle with CSPRNG
  for (let i = chars.length - 1; i > 0; i--) {
    const maxValid = Math.floor(256 / (i + 1)) * (i + 1);
    const buf = new Uint8Array(1);
    let j = 0;
    while (true) {
      window.crypto.getRandomValues(buf);
      if (buf[0] < maxValid) {
        j = buf[0] % (i + 1);
        break;
      }
    }
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }

  return chars.join('');
}

export function evaluatePasswordStrength(pw: string): {
  label: 'Weak' | 'Fair' | 'Strong' | 'Very Strong';
  score: number; // 1..4
} {
  if (!pw) return { label: 'Weak', score: 1 };
  let points = 0;
  if (pw.length >= 8) points++;
  if (pw.length >= 12) points++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) points++;
  if (/\d/.test(pw)) points++;
  if (/[^A-Za-z0-9]/.test(pw)) points++;

  if (points <= 2) return { label: 'Weak', score: 1 };
  if (points === 3) return { label: 'Fair', score: 2 };
  if (points === 4) return { label: 'Strong', score: 3 };
  return { label: 'Very Strong', score: 4 };
}

/** Validates external URLs strictly to http: or https: schemes */
export function sanitizeSafeHttpUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
