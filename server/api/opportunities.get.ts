import { getPublicOpportunities } from '../repositories/opportunities';

export default defineEventHandler(async () => {
  try {
    return {
      opportunities: await getPublicOpportunities(),
    };
  } catch (error) {
    console.error('Unable to load public opportunities.', error);
    throw createError({
      statusCode: 500,
      statusMessage: 'تعذر تحميل الفرص حاليًا.',
      data: {
        message: 'تعذر تحميل الفرص حاليًا.',
      },
    });
  }
});
