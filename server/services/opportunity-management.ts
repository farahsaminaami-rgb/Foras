import type {
  ManagedOpportunity,
  ManagedOpportunityResult,
  PrivateApplication,
} from '../../shared/types/application';
import {
  getStoredApplications,
  toPrivateApplication,
  type StoredApplication,
} from '../repositories/applications';
import {
  getStoredOpportunities,
  saveStoredOpportunities,
  type StoredOpportunity,
} from '../repositories/opportunities';
import type { StoragePaths } from '../repositories/storage-paths';
import { withStorageWriteLock } from '../repositories/storage-lock';
import { DomainError } from './domain-error';
import { validateOpportunityInput } from './publish-opportunity';
import { persistApplicationOpportunityChanges } from './persist-related-records';
import { verifySecretToken } from '../utils/secret-tokens';

function getConfirmedCount(applications: PrivateApplication[], opportunityId: string): number {
  return applications.filter((application) => (
    application.opportunity_id === opportunityId
    && application.status === 'confirmed'
  )).length;
}

function toManagedOpportunity(
  opportunity: StoredOpportunity,
  applications: StoredApplication[],
): ManagedOpportunity {
  const { management_token_hash: _tokenHash, ...managedOpportunity } = opportunity;
  const confirmed_volunteers = applications.filter(
    (application) => application.opportunity_id === opportunity.id
      && application.status === 'confirmed',
  ).length;

  return {
    ...managedOpportunity,
    confirmed_volunteers,
    remaining_volunteers: Math.max(
      opportunity.required_volunteers - confirmed_volunteers,
      0,
    ),
  };
}

function buildManagementResult(
  opportunity: StoredOpportunity,
  applications: StoredApplication[],
): ManagedOpportunityResult {
  return {
    opportunity: toManagedOpportunity(opportunity, applications),
    applications: applications
      .filter(({ opportunity_id }) => opportunity_id === opportunity.id)
      .map(toPrivateApplication),
  };
}

function findAuthorizedOpportunity(
  opportunities: StoredOpportunity[],
  opportunityId: string,
  token: unknown,
): StoredOpportunity {
  const opportunity = opportunities.find(({ id }) => id === opportunityId);

  if (!opportunity || !verifySecretToken(token, opportunity.management_token_hash)) {
    throw new DomainError('رابط إدارة الفرصة غير صالح.', 404);
  }

  return opportunity;
}

export async function getManagedOpportunity(
  opportunityId: string,
  token: unknown,
  paths: StoragePaths = {},
): Promise<ManagedOpportunityResult> {
  return withStorageWriteLock(async () => {
    const [opportunities, applications] = await Promise.all([
      getStoredOpportunities(paths.opportunitiesFile),
      getStoredApplications(paths.applicationsFile),
    ]);
    const opportunity = findAuthorizedOpportunity(opportunities, opportunityId, token);

    return buildManagementResult(opportunity, applications);
  });
}

export async function updateManagedOpportunity(
  opportunityId: string,
  token: unknown,
  value: unknown,
  paths: StoragePaths = {},
): Promise<ManagedOpportunityResult> {
  return withStorageWriteLock(async () => {
    const [opportunities, applications] = await Promise.all([
      getStoredOpportunities(paths.opportunitiesFile),
      getStoredApplications(paths.applicationsFile),
    ]);
    const opportunity = findAuthorizedOpportunity(opportunities, opportunityId, token);
    const confirmedCount = getConfirmedCount(applications, opportunityId);
    let updated: StoredOpportunity;

    if (
      typeof value === 'object'
      && value !== null
      && 'status' in value
      && (value.status === 'closed' || value.status === 'available')
    ) {
      if (value.status === 'available') {
        if (opportunity.status === 'completed' || confirmedCount >= opportunity.required_volunteers) {
          throw new DomainError('الفرصة مكتملة ولا يمكن إعادة فتحها.', 409);
        }

        updated = {
          ...opportunity,
          status: 'available',
          updated_at: new Date().toISOString(),
        };
      } else {
        updated = {
          ...opportunity,
          status: 'closed',
          updated_at: new Date().toISOString(),
        };
      }
    } else {
      const input = validateOpportunityInput(value);

      if (input.required_volunteers < confirmedCount) {
        throw new DomainError('لا يمكن خفض العدد المطلوب إلى أقل من الطلبات المؤكدة.', 409);
      }

      if (
        opportunity.status === 'completed'
        && input.required_volunteers !== opportunity.required_volunteers
      ) {
        throw new DomainError('لا يمكن تغيير سعة فرصة مكتملة أو إعادة فتحها يدويًا.', 409);
      }

      updated = {
        ...opportunity,
        ...input,
        status: opportunity.status === 'closed'
          ? 'closed'
          : confirmedCount >= input.required_volunteers
            ? 'completed'
            : 'available',
        updated_at: new Date().toISOString(),
      };
    }

    await saveStoredOpportunities(
      opportunities.map((record) => record.id === opportunityId ? updated : record),
      paths.opportunitiesFile,
    );

    return buildManagementResult(updated, applications);
  });
}

export async function deleteManagedOpportunity(
  opportunityId: string,
  token: unknown,
  paths: StoragePaths = {},
): Promise<void> {
  return withStorageWriteLock(async () => {
    const [opportunities, applications] = await Promise.all([
      getStoredOpportunities(paths.opportunitiesFile),
      getStoredApplications(paths.applicationsFile),
    ]);
    findAuthorizedOpportunity(opportunities, opportunityId, token);

    await persistApplicationOpportunityChanges(
      applications.filter(({ opportunity_id }) => opportunity_id !== opportunityId),
      applications,
      opportunities.filter(({ id }) => id !== opportunityId),
      paths,
    );
  });
}
