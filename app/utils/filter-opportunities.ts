import type { PublicOpportunity } from '../../shared/types/opportunity';

export type OpportunityLocationFilter = 'all' | 'remote' | 'in-person';

export function filterOpportunities(
  opportunities: PublicOpportunity[],
  searchTerm: string,
  locationFilter: OpportunityLocationFilter,
): PublicOpportunity[] {
  const normalizedSearchTerm = searchTerm.trim().toLowerCase();

  return opportunities.filter((opportunity) => {
    const matchesLocation = locationFilter === 'all'
      || (locationFilter === 'remote' ? opportunity.is_remote : !opportunity.is_remote);

    if (!matchesLocation) {
      return false;
    }

    if (!normalizedSearchTerm) {
      return true;
    }

    return [
      opportunity.title,
      opportunity.organization_name,
      opportunity.description,
      opportunity.location,
    ].some((value) => value.toLowerCase().includes(normalizedSearchTerm));
  });
}
