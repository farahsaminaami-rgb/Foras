import type { PrivateApplication } from '../../shared/types/application';
import { readJsonArray, writeJsonFile } from './json-file';
import { resolveDataFile } from './storage-paths';

export interface StoredApplication extends PrivateApplication {
  cancellation_token_hash: string;
}

const applicationsFile = resolveDataFile('applications.json');

function isStoredApplication(value: unknown): value is StoredApplication {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const application = value as Record<string, unknown>;
  return typeof application.id === 'string'
    && typeof application.opportunity_id === 'string'
    && typeof application.full_name === 'string'
    && typeof application.email === 'string'
    && typeof application.whatsapp_number === 'string'
    && (typeof application.bio_or_skills === 'string' || application.bio_or_skills === null)
    && (application.status === 'confirmed' || application.status === 'cancelled')
    && typeof application.cancellation_token_hash === 'string'
    && typeof application.created_at === 'string'
    && typeof application.updated_at === 'string';
}

export async function getStoredApplications(
  filePath = applicationsFile,
): Promise<StoredApplication[]> {
  return readJsonArray(filePath, isStoredApplication, 'applications');
}

export async function saveStoredApplications(
  records: StoredApplication[],
  filePath = applicationsFile,
): Promise<void> {
  await writeJsonFile(filePath, records);
}

export function toPrivateApplication(application: StoredApplication): PrivateApplication {
  const { cancellation_token_hash: _tokenHash, ...privateApplication } = application;
  return privateApplication;
}
