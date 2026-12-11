export type DomainErrorStatus = 400 | 404 | 409 | 429;

export class DomainError extends Error {
  constructor(
    message: string,
    readonly statusCode: DomainErrorStatus,
  ) {
    super(message);
    this.name = 'DomainError';
  }
}
