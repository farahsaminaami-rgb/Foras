import { getManagedOpportunity } from '../../../services/opportunity-management';
import { throwApiError } from '../../../utils/api-errors';
import { getBearerToken } from '../../../utils/bearer-token';

export default defineEventHandler(async (event) => {
  try {
    setResponseHeader(event, 'Cache-Control', 'no-store');
    const token = getBearerToken(event);
    return await getManagedOpportunity(getRouterParam(event, 'id') ?? '', token);
  } catch (error) {
    throwApiError(error, 'Unable to load managed opportunity.', 'تعذر تحميل بيانات إدارة الفرصة.');
  }
});
