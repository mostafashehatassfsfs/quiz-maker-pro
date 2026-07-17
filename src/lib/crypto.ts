const KEY_STORAGE_KEY = "quiz_teacher_encryption_key";
const KEY_ID_STORAGE_KEY = "quiz_teacher_key_id";

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

async function generateKey(): Promise<CryptoKey> {
  return crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
}

async function exportKey(key: CryptoKey): Promise<string> {
  const raw = await crypto.subtle.exportKey("raw", key);
  return arrayBufferToBase64(raw);
}

async function importKey(base64: string): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", base64ToArrayBuffer(base64), { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

export async function getTeacherKey(): Promise<{ key: CryptoKey; keyId: string }> {
  const stored = localStorage.getItem(KEY_STORAGE_KEY);
  const keyId = localStorage.getItem(KEY_ID_STORAGE_KEY) || "key_1";
  if (stored) {
    return { key: await importKey(stored), keyId };
  }
  const newKey = await generateKey();
  const exported = await exportKey(newKey);
  localStorage.setItem(KEY_STORAGE_KEY, exported);
  localStorage.setItem(KEY_ID_STORAGE_KEY, keyId);
  return { key: newKey, keyId };
}

export async function encryptForTeacher(plaintext: string): Promise<string> {
  const { key } = await getTeacherKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plaintext);
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoded);
  const combined = new Uint8Array(iv.length + encrypted.byteLength);
  combined.set(iv);
  combined.set(new Uint8Array(encrypted), iv.length);
  return arrayBufferToBase64(combined.buffer);
}

export async function decryptForTeacher(ciphertext: string): Promise<string> {
  const { key } = await getTeacherKey();
  const combined = new Uint8Array(base64ToArrayBuffer(ciphertext));
  const iv = combined.slice(0, 12);
  const encrypted = combined.slice(12);
  const decrypted = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, encrypted);
  return new TextDecoder().decode(decrypted);
}

export function hasEncryptionKey(): boolean {
  return !!localStorage.getItem(KEY_STORAGE_KEY);
}

export function getEncryptionKeyId(): string {
  return localStorage.getItem(KEY_ID_STORAGE_KEY) || "key_1";
}
