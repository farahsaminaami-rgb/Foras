import { getPublicOpportunityDetails } from '../../services/public-opportunities';
import { throwApiError } from '../../utils/api-errors';

export default defineEventHandler(async (event) => {
  try {
    return await getPublicOpportunityDetails(getRouterParam(event, 'id') ?? '');
  } catch (error) {
    throwApiError(error, 'Unable to load public opportunity details.', 'تعذر تحميل تفاصيل الفرصة.');
  }
});
