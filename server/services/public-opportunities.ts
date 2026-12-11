import { getPublicOpportunity } from '../repositories/opportunities';
import { DomainError } from './domain-error';

export async function getPublicOpportunityDetails(opportunityId: string) {
  const opportunity = await getPublicOpportunity(opportunityId);

  if (!opportunity) {
    throw new DomainError('الفرصة غير متاحة أو لم تعد موجودة.', 404);
  }

  return opportunity;
}
