import { DomainError } from '../services/domain-error';

const windows = new Map<string, number[]>();

export function assertRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  message: string,
): void {
  const now = Date.now();
  const stamps = (windows.get(key) ?? []).filter((stamp) => now - stamp < windowMs);

  if (stamps.length >= limit) {
    windows.set(key, stamps);
    throw new DomainError(message, 429);
  }

  stamps.push(now);
  windows.set(key, stamps);
}
