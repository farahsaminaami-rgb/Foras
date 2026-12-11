import { randomUUID } from 'node:crypto';
import type { PublishOpportunityInput } from '../../shared/types/opportunity';
export type { PublishOpportunityInput } from '../../shared/types/opportunity';
import {
  getPublicOpportunitiesFromRecords,
  getStoredOpportunities,
  saveStoredOpportunities,
  type StoredOpportunity,
} from '../repositories/opportunities';
import { withStorageWriteLock } from '../repositories/storage-lock';
import { createSecretToken } from '../utils/secret-tokens';
import { assertRateLimit } from '../utils/rate-limit';
import type { PublishedOpportunity } from '../../shared/types/opportunity';

export class PublishOpportunityError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PublishOpportunityError';
  }
}

function requiredText(value: unknown, label: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new PublishOpportunityError(`حقل ${label} إلزامي.`);
  }

  return value.trim();
}

function optionalDate(value: unknown, label: string): string | null {
  if (value === undefined || value === null || value === '') {
    return null;
  }

  if (
    typeof value !== 'string'
    || !/^\d{4}-\d{2}-\d{2}$/.test(value)
    || new Date(`${value}T00:00:00.000Z`).toISOString().slice(0, 10) !== value
  ) {
    throw new PublishOpportunityError(`${label} غير صالح.`);
  }

  return value;
}

export function validateOpportunityInput(value: unknown): PublishOpportunityInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new PublishOpportunityError('بيانات الفرصة غير صالحة.');
  }

  const input = value as Record<string, unknown>;
  const title = requiredText(input.title, 'اسم الفرصة');
  const organization_name = requiredText(input.organization_name, 'الجهة');
  const description = requiredText(input.description, 'الوصف');
  const organization_contact = requiredText(input.organization_contact, 'وسيلة التواصل');
  const location = typeof input.location === 'string' ? input.location.trim() : '';

  if (typeof input.required_volunteers !== 'number'
    || !Number.isInteger(input.required_volunteers)
    || input.required_volunteers <= 0) {
    throw new PublishOpportunityError('العدد المطلوب يجب أن يكون عددًا صحيحًا موجبًا.');
  }

  if (typeof input.is_remote !== 'boolean') {
    throw new PublishOpportunityError('يرجى تحديد ما إذا كانت الفرصة عن بُعد.');
  }

  if (!input.is_remote && !location) {
    throw new PublishOpportunityError('الموقع إلزامي للفرصة الحضورية.');
  }

  const start_date = optionalDate(input.start_date, 'تاريخ البداية');
  const end_date = optionalDate(input.end_date, 'تاريخ النهاية');

  if (start_date && end_date && end_date < start_date) {
    throw new PublishOpportunityError('تاريخ النهاية يجب ألا يسبق تاريخ البداية.');
  }

  return {
    title,
    organization_name,
    description,
    required_volunteers: input.required_volunteers,
    location,
    is_remote: input.is_remote,
    organization_contact,
    start_date,
    end_date,
  };
}

export async function publishOpportunity(
  value: unknown,
  filePath?: string,
  rateLimitKey?: string,
): Promise<PublishedOpportunity> {
  if (rateLimitKey) {
    assertRateLimit(
      `publish:${rateLimitKey}`,
      20,
      60_000,
      'تم تجاوز حد المحاولات المسموح. يرجى الانتظار قليلًا ثم المحاولة مرة أخرى.',
    );
  }

  const input = validateOpportunityInput(value);

  return withStorageWriteLock(async () => {
    const records = await getStoredOpportunities(filePath);
    const secret = createSecretToken();
    const now = new Date().toISOString();
    const opportunity: StoredOpportunity = {
      id: randomUUID(),
      ...input,
      status: 'available',
      management_token_hash: secret.hash,
      created_at: now,
      updated_at: now,
    };

    await saveStoredOpportunities([...records, opportunity], filePath);

    return {
      opportunity: getPublicOpportunitiesFromRecords([opportunity])[0],
      management_url: `/opportunities/${opportunity.id}/manage?token=${secret.token}`,
    };
  });
}
