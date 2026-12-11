import type { StoredApplication } from './applications';
import { getStoredApplications } from './applications';
import type { PublicOpportunity } from '../../shared/types/opportunity';
import { readJsonArray, writeJsonFile } from './json-file';
import { resolveDataFile } from './storage-paths';

export interface StoredOpportunity extends Omit<
  PublicOpportunity,
  'status' | 'confirmed_volunteers' | 'remaining_volunteers'
> {
  organization_contact: string;
  management_token_hash: string;
  created_at: string;
  updated_at: string;
  status: 'available' | 'completed' | 'closed';
}

const opportunitiesFile = resolveDataFile('opportunities.json');

function isStoredOpportunity(value: unknown): value is StoredOpportunity {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const opportunity = value as Record<string, unknown>;
  return typeof opportunity.id === 'string'
    && typeof opportunity.title === 'string'
    && typeof opportunity.organization_name === 'string'
    && typeof opportunity.description === 'string'
    && typeof opportunity.required_volunteers === 'number'
    && typeof opportunity.location === 'string'
    && typeof opportunity.is_remote === 'boolean'
    && (typeof opportunity.start_date === 'string' || opportunity.start_date === null)
    && (typeof opportunity.end_date === 'string' || opportunity.end_date === null)
    && (opportunity.status === 'available' || opportunity.status === 'completed' || opportunity.status === 'closed')
    && typeof opportunity.organization_contact === 'string'
    && typeof opportunity.management_token_hash === 'string'
    && typeof opportunity.created_at === 'string'
    && typeof opportunity.updated_at === 'string';
}

export async function getStoredOpportunities(
  filePath = opportunitiesFile,
): Promise<StoredOpportunity[]> {
  return readJsonArray(filePath, isStoredOpportunity, 'opportunities');
}

export async function saveStoredOpportunities(
  records: StoredOpportunity[],
  filePath = opportunitiesFile,
): Promise<void> {
  await writeJsonFile(filePath, records);
}

export function getPublicOpportunitiesFromRecords(
  records: StoredOpportunity[],
  applications: Pick<StoredApplication, 'opportunity_id' | 'status'>[] = [],
  includeCompleted = false,
): PublicOpportunity[] {
  const confirmedCounts = new Map<string, number>();
  for (const application of applications) {
    if (application.status === 'confirmed') {
      confirmedCounts.set(
        application.opportunity_id,
        (confirmedCounts.get(application.opportunity_id) ?? 0) + 1,
      );
    }
  }

  return records
    .filter((opportunity) => opportunity.status === 'available'
      || (includeCompleted && opportunity.status === 'completed'))
    .map((opportunity) => {
      const confirmed_volunteers = confirmedCounts.get(opportunity.id) ?? 0;
      return {
        id: opportunity.id,
        title: opportunity.title,
        organization_name: opportunity.organization_name,
        description: opportunity.description,
        required_volunteers: opportunity.required_volunteers,
        location: opportunity.location,
        is_remote: opportunity.is_remote,
        start_date: opportunity.start_date,
        end_date: opportunity.end_date,
        status: opportunity.status === 'completed' ? 'completed' : 'available',
        confirmed_volunteers,
        remaining_volunteers: Math.max(
          opportunity.required_volunteers - confirmed_volunteers,
          0,
        ),
      };
    });
}

export async function getPublicOpportunities(): Promise<PublicOpportunity[]> {
  const [opportunities, applications] = await Promise.all([
    getStoredOpportunities(),
    getStoredApplications(),
  ]);
  return getPublicOpportunitiesFromRecords(opportunities, applications);
}

export async function getPublicOpportunity(opportunityId: string): Promise<PublicOpportunity | undefined> {
  const [opportunities, applications] = await Promise.all([
    getStoredOpportunities(),
    getStoredApplications(),
  ]);
  return getPublicOpportunitiesFromRecords(opportunities, applications, true)
    .find(({ id }) => id === opportunityId);
}
