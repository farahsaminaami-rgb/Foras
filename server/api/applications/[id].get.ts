import { getApplicationStatus } from '../../services/applications';
import { throwApiError } from '../../utils/api-errors';
import { getBearerToken } from '../../utils/bearer-token';

export default defineEventHandler(async (event) => {
  try {
    setResponseHeader(event, 'Cache-Control', 'no-store');
    const token = getBearerToken(event);
    return await getApplicationStatus(getRouterParam(event, 'id') ?? '', token);
  } catch (error) {
    throwApiError(error, 'Unable to load application status.', 'تعذر تحميل حالة الطلب حاليًا.');
  }
});
