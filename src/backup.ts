/**
 * Zero-dependency WebCrypto Passphrase-Encrypted Offline Backup for nMiti Core.
 *
 * Uses PBKDF2 (SHA-256, 120,000 iterations) + AES-GCM (256-bit) via standard
 * `globalThis.crypto.subtle` so saved birth charts and custom observer pins
 * can be exported/restored safely offline without server storage.
 *
 * @module backup
 */

export interface EncryptedBackupEnvelope {
  format: 'nmiti-encrypted-backup-v1';
  kdf: 'PBKDF2-SHA256';
  iterations: number;
  cipher: 'AES-GCM-256';
  saltB64: string;
  ivB64: string;
  ciphertextB64: string;
  exportedAtIso: string;
}

const MIN_PBKDF2_ITERATIONS = 100_000;
const MAX_PBKDF2_ITERATIONS = 1_000_000;
const DEFAULT_PBKDF2_ITERATIONS = 120_000;
const MAX_BACKUP_BYTES = 5 * 1024 * 1024;
const SALT_BYTES = 16;
const IV_BYTES = 12;

function getSubtle(): SubtleCrypto {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('WebCrypto SubtleCrypto API is unavailable in this environment');
  }
  return subtle;
}

function toBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function fromBase64(b64: string, fieldName: string): Uint8Array<ArrayBuffer> {
  if (typeof b64 !== 'string' || b64.length === 0 || b64.length > MAX_BACKUP_BYTES * 1.4) {
    throw new Error(`Invalid or oversized ${fieldName} field in backup envelope`);
  }
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(b64)) {
    throw new Error(`Malformed base64 in ${fieldName} field`);
  }
  if (typeof Buffer !== 'undefined') {
    const buf = Buffer.from(b64, 'base64');
    const copy = new Uint8Array(new ArrayBuffer(buf.length));
    copy.set(buf);
    return copy;
  }
  const bin = atob(b64);
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i += 1) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

async function deriveAesKey(
  passphrase: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number
): Promise<CryptoKey> {
  const subtle = getSubtle();
  const enc = new TextEncoder().encode(passphrase);
  const baseKey = await subtle.importKey('raw', enc, 'PBKDF2', false, ['deriveKey']);
  return subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

/**
 * Encrypt any JSON-serializable backup payload with a user passphrase.
 */
export async function encryptBackupPayload(
  payload: unknown,
  passphrase: string
): Promise<EncryptedBackupEnvelope> {
  if (typeof passphrase !== 'string' || passphrase.length < 4) {
    throw new Error('Passphrase must be at least 4 characters long');
  }
  if (passphrase.length > 512) {
    throw new Error('Passphrase must not exceed 512 characters');
  }
  const serialized = JSON.stringify(payload);
  if (typeof serialized !== 'string') {
    throw new Error('Backup payload must be JSON-serializable');
  }
  const plainBytes = new TextEncoder().encode(serialized);
  if (plainBytes.byteLength > MAX_BACKUP_BYTES) {
    throw new Error('Backup payload exceeds the 5 MB safety limit');
  }
  const subtle = getSubtle();
  const salt = new Uint8Array(new ArrayBuffer(SALT_BYTES));
  const iv = new Uint8Array(new ArrayBuffer(IV_BYTES));
  globalThis.crypto.getRandomValues(salt);
  globalThis.crypto.getRandomValues(iv);
  const key = await deriveAesKey(passphrase, salt, DEFAULT_PBKDF2_ITERATIONS);
  const cipherBuf = await subtle.encrypt({ name: 'AES-GCM', iv }, key, plainBytes);
  return {
    format: 'nmiti-encrypted-backup-v1',
    kdf: 'PBKDF2-SHA256',
    iterations: DEFAULT_PBKDF2_ITERATIONS,
    cipher: 'AES-GCM-256',
    saltB64: toBase64(salt),
    ivB64: toBase64(iv),
    ciphertextB64: toBase64(new Uint8Array(cipherBuf)),
    exportedAtIso: new Date().toISOString(),
  };
}

/**
 * Decrypt an nMiti encrypted backup envelope using the original passphrase.
 */
export async function decryptBackupPayload<T = unknown>(
  envelope: EncryptedBackupEnvelope,
  passphrase: string
): Promise<T> {
  if (
    !envelope ||
    typeof envelope !== 'object' ||
    envelope.format !== 'nmiti-encrypted-backup-v1' ||
    envelope.kdf !== 'PBKDF2-SHA256' ||
    envelope.cipher !== 'AES-GCM-256'
  ) {
    throw new Error('Unsupported or corrupted backup file format');
  }
  if (typeof passphrase !== 'string' || passphrase.length === 0 || passphrase.length > 512) {
    throw new Error('Valid passphrase is required to decrypt backup');
  }
  const iterations = envelope.iterations;
  if (
    typeof iterations !== 'number' ||
    !Number.isInteger(iterations) ||
    iterations < MIN_PBKDF2_ITERATIONS ||
    iterations > MAX_PBKDF2_ITERATIONS
  ) {
    throw new Error('Unsupported key-derivation iteration count in backup envelope');
  }
  const subtle = getSubtle();
  const salt = fromBase64(envelope.saltB64, 'saltB64');
  const iv = fromBase64(envelope.ivB64, 'ivB64');
  const ciphertext = fromBase64(envelope.ciphertextB64, 'ciphertextB64');
  if (salt.byteLength !== SALT_BYTES) {
    throw new Error('Invalid salt length in backup envelope');
  }
  if (iv.byteLength !== IV_BYTES) {
    throw new Error('Invalid IV length in backup envelope');
  }
  if (ciphertext.byteLength < 16) {
    throw new Error('Invalid ciphertext length in backup envelope');
  }
  const key = await deriveAesKey(passphrase, salt, iterations);
  try {
    const plainBuf = await subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext);
    const jsonText = new TextDecoder().decode(plainBuf);
    return JSON.parse(jsonText) as T;
  } catch {
    throw new Error('Incorrect passphrase or tampered backup file');
  }
}
