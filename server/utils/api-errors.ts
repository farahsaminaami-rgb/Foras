import { DomainError } from '../services/domain-error';
import { PublishOpportunityError } from '../services/publish-opportunity';

export function throwApiError(
  error: unknown,
  operation: string,
  fallbackMessage: string,
): never {
  if (error instanceof DomainError) {
    throw createError({
      statusCode: error.statusCode,
      statusMessage: error.message,
      data: {
        message: error.message,
      },
    });
  }

  if (error instanceof PublishOpportunityError) {
    throw createError({
      statusCode: 400,
      statusMessage: error.message,
      data: {
        message: error.message,
      },
    });
  }

  const statusCode = typeof error === 'object'
    && error !== null
    && 'statusCode' in error
    ? (error as { statusCode?: unknown }).statusCode
    : undefined;

  if (error instanceof SyntaxError || statusCode === 400) {
    throw createError({
      statusCode: 400,
      statusMessage: 'بيانات غير صالحة الصيغة.',
      data: {
        message: 'بيانات غير صالحة الصيغة.',
      },
    });
  }

  console.error(operation, error);
  throw createError({
    statusCode: 500,
    statusMessage: fallbackMessage,
    data: {
      message: fallbackMessage,
    },
  });
}
