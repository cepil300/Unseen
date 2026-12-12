export interface EncryptedEnvelope {
  v: 1;
  iv: string;
  ct: string;
}

export interface EphemeralKeyPair {
  keyPair: CryptoKeyPair;
  publicJwk: JsonWebKey;
}

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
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

export function isE2eeSupported(): boolean {
  return typeof window !== 'undefined' && Boolean(window.crypto?.subtle);
}

export async function generateEcdhKeyPair(): Promise<EphemeralKeyPair> {
  const keyPair = await window.crypto.subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    ['deriveBits'],
  );
  const publicJwk = await window.crypto.subtle.exportKey('jwk', keyPair.publicKey);
  return { keyPair, publicJwk };
}

export async function deriveRoomAesKey(
  privateKey: CryptoKey,
  partnerPublicJwk: JsonWebKey,
  roomId: string,
): Promise<CryptoKey> {
  if (!partnerPublicJwk || partnerPublicJwk.kty !== 'EC' || partnerPublicJwk.crv !== 'P-256') {
    throw new Error('Invalid partner ECDH public key');
  }

  const partnerPublicKey = await window.crypto.subtle.importKey(
    'jwk',
    partnerPublicJwk,
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    [],
  );

  const sharedBits = await window.crypto.subtle.deriveBits(
    { name: 'ECDH', public: partnerPublicKey },
    privateKey,
    256,
  );

  const hkdfKey = await window.crypto.subtle.importKey(
    'raw',
    sharedBits,
    'HKDF',
    false,
    ['deriveKey'],
  );

  return window.crypto.subtle.deriveKey(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: textEncoder.encode(roomId),
      info: textEncoder.encode('unseen-e2ee-v1'),
    },
    hkdfKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function deriveSafetyCode(
  myPublicJwk: JsonWebKey,
  partnerPublicJwk: JsonWebKey,
  roomId: string,
): Promise<string> {
  const keys = [
    `${myPublicJwk.x || ''}.${myPublicJwk.y || ''}`,
    `${partnerPublicJwk.x || ''}.${partnerPublicJwk.y || ''}`,
  ].sort();
  const digest = await window.crypto.subtle.digest(
    'SHA-256',
    textEncoder.encode(`${roomId}|${keys[0]}|${keys[1]}`),
  );
  const bytes = new Uint8Array(digest);
  const hex = Array.from(bytes.slice(0, 4))
    .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
    .join('');
  return `${hex.slice(0, 4)}-${hex.slice(4, 8)}`;
}

export async function encryptPayload(
  aesKey: CryptoKey,
  data: unknown,
  roomId: string,
): Promise<EncryptedEnvelope> {
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const plaintext = textEncoder.encode(JSON.stringify(data));
  const ciphertext = await window.crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv: toArrayBuffer(iv),
      additionalData: textEncoder.encode(roomId),
    },
    aesKey,
    plaintext,
  );

  return {
    v: 1,
    iv: bytesToBase64(iv),
    ct: bytesToBase64(new Uint8Array(ciphertext)),
  };
}

export async function decryptPayload<T>(
  aesKey: CryptoKey,
  envelope: EncryptedEnvelope,
  roomId: string,
): Promise<T | null> {
  if (!envelope || envelope.v !== 1 || typeof envelope.iv !== 'string' || typeof envelope.ct !== 'string') {
    return null;
  }

  try {
    const iv = base64ToBytes(envelope.iv);
    if (iv.byteLength !== 12) return null;
    const ct = base64ToBytes(envelope.ct);
    const plaintext = await window.crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: toArrayBuffer(iv),
        additionalData: textEncoder.encode(roomId),
      },
      aesKey,
      toArrayBuffer(ct),
    );
    return JSON.parse(textDecoder.decode(plaintext)) as T;
  } catch {
    return null;
  }
}

export function isEncryptedEnvelope(value: unknown): value is EncryptedEnvelope {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<EncryptedEnvelope>;
  return candidate.v === 1 && typeof candidate.iv === 'string' && typeof candidate.ct === 'string';
}
