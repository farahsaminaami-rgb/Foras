import { randomUUID } from 'node:crypto';
import type {
  ApplicationStatusResult,
  SubmitApplicationInput,
  SubmittedApplication,
} from '../../shared/types/application';
import {
  getStoredApplications,
  type StoredApplication,
} from '../repositories/applications';
import {
  getStoredOpportunities,
  saveStoredOpportunities,
} from '../repositories/opportunities';
import type { StoragePaths } from '../repositories/storage-paths';
import { withStorageWriteLock } from '../repositories/storage-lock';
import { DomainError } from './domain-error';
import { persistApplicationOpportunityChanges } from './persist-related-records';
import { createSecretToken, verifySecretToken } from '../utils/secret-tokens';
import { assertRateLimit } from '../utils/rate-limit';

function requiredText(value: unknown, label: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new DomainError(`حقل ${label} إلزامي.`, 400);
  }

  return value.trim();
}

function validateInput(value: unknown): SubmitApplicationInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new DomainError('بيانات التقديم غير صالحة.', 400);
  }

  const input = value as Record<string, unknown>;
  const full_name = requiredText(input.full_name, 'الاسم الكامل');
  const email = requiredText(input.email, 'البريد الإلكتروني').toLowerCase();
  const whatsappNumber = requiredText(input.whatsapp_number, 'رقم الواتساب');
  const bioValue = input.bio_or_skills;

  if (!/^[^\s@.]+(\.[^\s@.]+)*@[^\s@.]+(\.[^\s@.]+)+$/.test(email)) {
    throw new DomainError('صيغة البريد الإلكتروني غير صالحة.', 400);
  }

  if (!/^\+?\d[\d\s().-]*$/.test(whatsappNumber)) {
    throw new DomainError('صيغة رقم الواتساب غير صالحة.', 400);
  }

  const whatsapp_number = whatsappNumber.replace(/\D/g, '');
  if (whatsapp_number.length < 7 || whatsapp_number.length > 15) {
    throw new DomainError('صيغة رقم الواتساب غير صالحة.', 400);
  }

  if (
    bioValue !== undefined
    && bioValue !== null
    && typeof bioValue !== 'string'
  ) {
    throw new DomainError('النبذة أو المهارات غير صالحة.', 400);
  }

  return {
    full_name,
    email,
    whatsapp_number,
    bio_or_skills: typeof bioValue === 'string' && bioValue.trim()
      ? bioValue.trim()
      : null,
  };
}

function getConfirmedCount(applications: StoredApplication[], opportunityId: string): number {
  return applications.filter((application) => (
    application.opportunity_id === opportunityId
    && application.status === 'confirmed'
  )).length;
}

export async function submitApplication(
  opportunityId: string,
  value: unknown,
  paths: StoragePaths = {},
  rateLimitKey?: string,
): Promise<SubmittedApplication> {
  if (rateLimitKey) {
    assertRateLimit(
      `apply:${rateLimitKey}:${opportunityId}`,
      15,
      60_000,
      'تم تجاوز حد المحاولات المسموح. يرجى الانتظار قليلًا ثم المحاولة مرة أخرى.',
    );
  }

  const input = validateInput(value);

  return withStorageWriteLock(async () => {
    const opportunities = await getStoredOpportunities(paths.opportunitiesFile);
    const applications = await getStoredApplications(paths.applicationsFile);
    const opportunity = opportunities.find(({ id }) => id === opportunityId);

    if (!opportunity) {
      throw new DomainError('الفرصة المطلوبة غير موجودة.', 404);
    }

    if (opportunity.status === 'closed') {
      throw new DomainError('الفرصة مغلقة ولا تقبل طلبات جديدة.', 409);
    }

    const confirmedCount = getConfirmedCount(applications, opportunityId);
    if (confirmedCount >= opportunity.required_volunteers) {
      if (opportunity.status !== 'completed') {
        await saveStoredOpportunities(
          opportunities.map((record) => record.id === opportunityId
            ? { ...record, status: 'completed', updated_at: new Date().toISOString() }
            : record),
          paths.opportunitiesFile,
        );
      }

      throw new DomainError('اكتمل عدد المقاعد المتاحة لهذه الفرصة.', 409);
    }

    if (opportunity.status !== 'available') {
      throw new DomainError('الفرصة مكتملة ولا تقبل طلبات جديدة.', 409);
    }

    const hasDuplicate = applications.some((application) => (
      application.opportunity_id === opportunityId
      && application.status === 'confirmed'
      && (application.email === input.email
        || application.whatsapp_number === input.whatsapp_number)
    ));

    if (hasDuplicate) {
      throw new DomainError('لديك طلب مؤكد سابق لهذه الفرصة باستخدام بيانات التواصل نفسها.', 409);
    }

    const secret = createSecretToken();
    const now = new Date().toISOString();
    const application: StoredApplication = {
      id: randomUUID(),
      opportunity_id: opportunityId,
      ...input,
      status: 'confirmed',
      cancellation_token_hash: secret.hash,
      created_at: now,
      updated_at: now,
    };
    const nextApplications = [...applications, application];
    const nextConfirmedCount = confirmedCount + 1;
    const nextOpportunities = opportunities.map((record) => record.id === opportunityId
      ? {
          ...record,
          status: nextConfirmedCount >= record.required_volunteers ? 'completed' : 'available',
          updated_at: now,
        }
      : record);

    await persistApplicationOpportunityChanges(
      nextApplications,
      applications,
      nextOpportunities,
      paths,
    );

    return {
      application_id: application.id,
      status: 'confirmed',
      tracking_url: `/applications/${application.id}?token=${secret.token}`,
      remaining_volunteers: Math.max(
        opportunity.required_volunteers - nextConfirmedCount,
        0,
      ),
      opportunity_status: nextConfirmedCount >= opportunity.required_volunteers
        ? 'completed'
        : 'available',
    };
  });
}

export async function getApplicationStatus(
  applicationId: string,
  token: unknown,
  paths: StoragePaths = {},
): Promise<ApplicationStatusResult> {
  return withStorageWriteLock(async () => {
    const [applications, opportunities] = await Promise.all([
      getStoredApplications(paths.applicationsFile),
      getStoredOpportunities(paths.opportunitiesFile),
    ]);
    const application = applications.find(({ id }) => id === applicationId);

    if (!application || !verifySecretToken(token, application.cancellation_token_hash)) {
      throw new DomainError('رابط متابعة الطلب غير صالح.', 404);
    }

    const opportunity = opportunities.find(({ id }) => id === application.opportunity_id);
    if (!opportunity) {
      throw new DomainError('الفرصة المرتبطة بالطلب غير موجودة.', 404);
    }

    return {
      application: {
        id: application.id,
        full_name: application.full_name,
        status: application.status,
      },
      opportunity: {
        id: opportunity.id,
        title: opportunity.title,
        status: opportunity.status,
      },
    };
  });
}

export async function cancelApplication(
  applicationId: string,
  token: unknown,
  paths: StoragePaths = {},
): Promise<{ status: 'cancelled'; changed: boolean }> {
  return withStorageWriteLock(async () => {
    const applications = await getStoredApplications(paths.applicationsFile);
    const opportunities = await getStoredOpportunities(paths.opportunitiesFile);
    const application = applications.find(({ id }) => id === applicationId);

    if (!application || !verifySecretToken(token, application.cancellation_token_hash)) {
      throw new DomainError('رابط إلغاء الطلب غير صالح.', 404);
    }

    if (application.status === 'cancelled') {
      return { status: 'cancelled', changed: false };
    }

    const opportunity = opportunities.find(({ id }) => id === application.opportunity_id);
    if (!opportunity) {
      throw new DomainError('الفرصة المرتبطة بالطلب غير موجودة.', 404);
    }

    const now = new Date().toISOString();
    const nextApplications = applications.map((record) => record.id === applicationId
      ? { ...record, status: 'cancelled', updated_at: now }
      : record);
    const confirmedAfterCancellation = getConfirmedCount(applications, opportunity.id) - 1;
    const nextOpportunities = opportunities.map((record) => record.id === opportunity.id
      ? {
          ...record,
          status: record.status === 'closed'
            ? 'closed'
            : confirmedAfterCancellation < record.required_volunteers
              ? 'available'
              : 'completed',
          updated_at: now,
        }
      : record);

    await persistApplicationOpportunityChanges(
      nextApplications,
      applications,
      nextOpportunities,
      paths,
    );

    return { status: 'cancelled', changed: true };
  });
}
