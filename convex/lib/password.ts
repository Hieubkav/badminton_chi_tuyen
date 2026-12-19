import bcrypt from "bcryptjs";

const LEGACY_PREFIX = "sh_";
const PBKDF2_PREFIX = "pbkdf2$";
// LOGIC: 100_000 vòng là mức tối đa an toàn được hỗ trợ ổn định trên Web Crypto V8 isolate,
// chạy native C++/Rust trong vài chục ms thay vì bcryptjs thuần JS dễ vượt giới hạn 1s của Convex mutation.
const PBKDF2_ITERATIONS = 100_000;
const PBKDF2_SALT_BYTES = 16;
const PBKDF2_HASH_BITS = 256;
const PBKDF2_MIN_ITERATIONS = 1000;
const PBKDF2_MAX_ITERATIONS = 1_000_000;
const HEX_PATTERN = /^[0-9a-f]+$/i;
const DIGITS_PATTERN = /^\d+$/;

function bytesToHex(bytes: Uint8Array): string {
  let hex = "";
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i]!.toString(16).padStart(2, "0");
  }
  return hex;
}

function hexToBuffer(hex: string): ArrayBuffer | null {
  if (hex.length === 0 || hex.length % 2 !== 0 || !HEX_PATTERN.test(hex)) {
    return null;
  }
  const buffer = new ArrayBuffer(hex.length / 2);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return buffer;
}

function timingSafeEqualString(a: string, b: string): boolean {
  const maxLen = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < maxLen; i += 1) {
    const codeA = i < a.length ? a.charCodeAt(i) : 0;
    const codeB = i < b.length ? b.charCodeAt(i) : 0;
    diff |= codeA ^ codeB;
  }
  return diff === 0;
}

async function derivePbkdf2Hex(
  password: string,
  salt: ArrayBuffer,
  iterations: number
): Promise<string> {
  const passwordBytes = new TextEncoder().encode(password);
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    passwordBytes,
    { name: "PBKDF2" },
    false,
    ["deriveBits"]
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      hash: "SHA-256",
      iterations,
      name: "PBKDF2",
      salt,
    },
    keyMaterial,
    PBKDF2_HASH_BITS
  );
  return bytesToHex(new Uint8Array(derivedBits));
}

function parsePbkdf2Hash(hashedPassword: string): {
  expectedHex: string;
  iterations: number;
  salt: ArrayBuffer;
} | null {
  const parts = hashedPassword.split("$");
  if (parts.length !== 4 || parts[0] !== "pbkdf2") {
    return null;
  }
  const iterationsRaw = parts[1] ?? "";
  if (!DIGITS_PATTERN.test(iterationsRaw)) {
    return null;
  }
  const iterations = Number.parseInt(iterationsRaw, 10);
  if (
    !Number.isSafeInteger(iterations) ||
    iterations < PBKDF2_MIN_ITERATIONS ||
    iterations > PBKDF2_MAX_ITERATIONS
  ) {
    return null;
  }
  const salt = hexToBuffer(parts[2] ?? "");
  const expectedHex = (parts[3] ?? "").toLowerCase();
  if (!salt || expectedHex.length !== PBKDF2_HASH_BITS / 4 || !HEX_PATTERN.test(expectedHex)) {
    return null;
  }
  return { expectedHex, iterations, salt };
}

export function legacyHashPassword(password: string): string {
  let hash = 0;
  for (let i = 0; i < password.length; i++) {
    const char = password.codePointAt(i);
    if (char === undefined) {
      continue;
    }
    hash = ((hash << 5) - hash) + char;
    hash &= hash;
  }
  return `${LEGACY_PREFIX}${Math.abs(hash).toString(16)}_${password.length}`;
}

export async function hashPassword(password: string): Promise<string> {
  const saltBuffer = new ArrayBuffer(PBKDF2_SALT_BYTES);
  const saltBytes = new Uint8Array(saltBuffer);
  crypto.getRandomValues(saltBytes);
  const derivedHex = await derivePbkdf2Hex(password, saltBuffer, PBKDF2_ITERATIONS);
  return `${PBKDF2_PREFIX}${PBKDF2_ITERATIONS}$${bytesToHex(saltBytes)}$${derivedHex}`;
}

export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
  if (!hashedPassword) {
    return false;
  }
  if (hashedPassword.startsWith(PBKDF2_PREFIX)) {
    const parsed = parsePbkdf2Hash(hashedPassword);
    if (!parsed) {
      return false;
    }
    const derivedHex = await derivePbkdf2Hex(password, parsed.salt, parsed.iterations);
    return timingSafeEqualString(derivedHex, parsed.expectedHex);
  }
  if (hashedPassword.startsWith(LEGACY_PREFIX)) {
    return timingSafeEqualString(legacyHashPassword(password), hashedPassword);
  }
  if (hashedPassword.startsWith("$2")) {
    try {
      return bcrypt.compareSync(password, hashedPassword);
    } catch {
      return false;
    }
  }
  return false;
}

export function needsPasswordRehash(hashedPassword: string): boolean {
  if (!hashedPassword) {
    return false;
  }
  if (!hashedPassword.startsWith(PBKDF2_PREFIX)) {
    return true;
  }
  const parsed = parsePbkdf2Hash(hashedPassword);
  return !parsed || parsed.iterations < PBKDF2_ITERATIONS;
}
