import { updateManagedOpportunity } from '../../../services/opportunity-management';
import { throwApiError } from '../../../utils/api-errors';
import { getBearerToken } from '../../../utils/bearer-token';

export default defineEventHandler(async (event) => {
  try {
    setResponseHeader(event, 'Cache-Control', 'no-store');
    const token = getBearerToken(event);
    const body: unknown = await readBody(event);
    return await updateManagedOpportunity(getRouterParam(event, 'id') ?? '', token, body);
  } catch (error) {
    throwApiError(error, 'Unable to update managed opportunity.', 'تعذر تحديث الفرصة حاليًا.');
  }
});
