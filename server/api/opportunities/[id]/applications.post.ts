import { submitApplication } from '../../../services/applications';
import { throwApiError } from '../../../utils/api-errors';

export default defineEventHandler(async (event) => {
  try {
    setResponseHeader(event, 'Cache-Control', 'no-store');
    const body: unknown = await readBody(event);
    return await submitApplication(
      getRouterParam(event, 'id') ?? '',
      body,
      {},
      getRequestIP(event) ?? 'unknown',
    );
  } catch (error) {
    throwApiError(error, 'Unable to submit application.', 'تعذر إرسال طلب التقديم حاليًا.');
  }
});
