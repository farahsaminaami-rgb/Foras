export function getBearerToken(event: H3Event): string | undefined {
  const authorization = getHeader(event, 'authorization');
  const match = authorization?.match(/^Bearer\s+(.+)$/i);
  return match?.[1];
}
