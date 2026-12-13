import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const options = { N: 131072, r: 8, p: 1, maxmem: 256 * 1024 * 1024 };
const prefix = `scrypt$${options.N}$${options.r}$${options.p}`;

// Один хеш занимает ~128 МБ, а у контейнера 768: считаем не больше двух сразу, остальные ждут
const MAX_PARALLEL = 2;
let running = 0;
const waiting: (() => void)[] = [];

async function deriveKey(password: string, salt: Buffer): Promise<Buffer> {
  if (running >= MAX_PARALLEL) await new Promise<void>((resolve) => waiting.push(resolve));
  else running += 1;
  try {
    return await computeKey(password, salt);
  } finally {
    // место сразу переходит следующему в очереди
    const next = waiting.shift();
    if (next) next();
    else running -= 1;
  }
}

function computeKey(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, options, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await deriveKey(password, salt);

  return [prefix, salt.toString("hex"), key.toString("hex")].join("$");
}

export async function verifyPassword(
  password: string,
  storedHash: string,
): Promise<boolean> {
  if (!storedHash.startsWith(prefix + "$")) return false;

  const parts = storedHash.slice(prefix.length + 1).split("$");
  if (parts.length !== 2) return false;

  const [saltHex, keyHex] = parts;
  if (!/^[a-f0-9]{32}$/.test(saltHex)) return false;
  if (!/^[a-f0-9]{128}$/.test(keyHex)) return false;

  const actualKey = await deriveKey(password, Buffer.from(saltHex, "hex"));
  const expectedKey = Buffer.from(keyHex, "hex");

  return timingSafeEqual(actualKey, expectedKey);
}