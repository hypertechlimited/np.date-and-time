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

function fromBase64(b64: string): Uint8Array<ArrayBuffer> {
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
  if (!passphrase || passphrase.length < 4) {
    throw new Error('Passphrase must be at least 4 characters long');
  }
  const subtle = getSubtle();
  const salt = new Uint8Array(new ArrayBuffer(16));
  const iv = new Uint8Array(new ArrayBuffer(12));
  globalThis.crypto.getRandomValues(salt);
  globalThis.crypto.getRandomValues(iv);
  const iterations = 120_000;
  const key = await deriveAesKey(passphrase, salt, iterations);
  const plainBytes = new TextEncoder().encode(JSON.stringify(payload));
  const cipherBuf = await subtle.encrypt({ name: 'AES-GCM', iv }, key, plainBytes);
  return {
    format: 'nmiti-encrypted-backup-v1',
    kdf: 'PBKDF2-SHA256',
    iterations,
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
  if (!envelope || envelope.format !== 'nmiti-encrypted-backup-v1') {
    throw new Error('Unsupported or corrupted backup file format');
  }
  if (!passphrase) {
    throw new Error('Passphrase is required to decrypt backup');
  }
  const subtle = getSubtle();
  const salt = fromBase64(envelope.saltB64);
  const iv = fromBase64(envelope.ivB64);
  const ciphertext = fromBase64(envelope.ciphertextB64);
  const key = await deriveAesKey(passphrase, salt, envelope.iterations || 120_000);
  try {
    const plainBuf = await subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext);
    const jsonText = new TextDecoder().decode(plainBuf);
    return JSON.parse(jsonText) as T;
  } catch {
    throw new Error('Incorrect passphrase or tampered backup file');
  }
}
