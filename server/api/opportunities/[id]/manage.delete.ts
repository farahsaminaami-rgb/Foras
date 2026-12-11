import { deleteManagedOpportunity } from '../../../services/opportunity-management';
import { throwApiError } from '../../../utils/api-errors';
import { getBearerToken } from '../../../utils/bearer-token';

export default defineEventHandler(async (event) => {
  try {
    setResponseHeader(event, 'Cache-Control', 'no-store');
    const token = getBearerToken(event);
    await deleteManagedOpportunity(getRouterParam(event, 'id') ?? '', token);
    return { deleted: true };
  } catch (error) {
    throwApiError(error, 'Unable to delete managed opportunity.', 'تعذر حذف الفرصة حاليًا.');
  }
});
