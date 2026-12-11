import {
  PublishOpportunityError,
  publishOpportunity,
} from '../services/publish-opportunity';

export default defineEventHandler(async (event) => {
  try {
    setResponseHeader(event, 'Cache-Control', 'no-store');
    const body: unknown = await readBody(event);
    return await publishOpportunity(body, undefined, getRequestIP(event) ?? 'unknown');
  } catch (error) {
    if (error instanceof PublishOpportunityError) {
      throw createError({
        statusCode: 400,
        statusMessage: error.message,
        data: {
          message: error.message,
        },
      });
    }

    if (error instanceof SyntaxError) {
      throw createError({
        statusCode: 400,
        statusMessage: 'بيانات غير صالحة الصيغة.',
        data: {
          message: 'بيانات غير صالحة الصيغة.',
        },
      });
    }

    console.error('Unable to publish opportunity.', error);
    throw createError({
      statusCode: 500,
      statusMessage: 'تعذر نشر الفرصة حاليًا.',
      data: {
        message: 'تعذر نشر الفرصة حاليًا.',
      },
    });
  }
});
