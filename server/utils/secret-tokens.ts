import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

export function hashSecret(secret: string): string {
  return createHash('sha256').update(secret).digest('hex');
}

export function createSecretToken(): { token: string; hash: string } {
  const token = randomBytes(32).toString('hex');
  return {
    token,
    hash: hashSecret(token),
  };
}

export function verifySecretToken(token: unknown, expectedHash: string): boolean {
  if (
    typeof token !== 'string'
    || !/^[a-f\d]{64}$/i.test(expectedHash)
  ) {
    return false;
  }

  const providedHash = Buffer.from(hashSecret(token), 'hex');
  const storedHash = Buffer.from(expectedHash, 'hex');

  return providedHash.length === storedHash.length
    && timingSafeEqual(providedHash, storedHash);
}
