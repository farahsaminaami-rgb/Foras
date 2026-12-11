import {
  saveStoredApplications,
  type StoredApplication,
} from '../repositories/applications';
import {
  saveStoredOpportunities,
  type StoredOpportunity,
} from '../repositories/opportunities';
import type { StoragePaths } from '../repositories/storage-paths';

export async function persistApplicationOpportunityChanges(
  applications: StoredApplication[],
  previousApplications: StoredApplication[],
  opportunities: StoredOpportunity[],
  paths: StoragePaths,
): Promise<void> {
  await saveStoredApplications(applications, paths.applicationsFile);

  try {
    await saveStoredOpportunities(opportunities, paths.opportunitiesFile);
  } catch (writeError) {
    try {
      await saveStoredApplications(previousApplications, paths.applicationsFile);
    } catch (rollbackError) {
      throw new AggregateError(
        [writeError, rollbackError],
        'Unable to persist consistent application and opportunity records.',
      );
    }

    throw writeError;
  }
}
