import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { afterEach, describe, expect, it } from 'vitest';
import {
  publishOpportunity,
  type PublishOpportunityInput,
} from '../server/services/publish-opportunity';

const temporaryDirectories: string[] = [];

async function createTemporaryFilePath(): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), 'volunteer-publish-'));
  temporaryDirectories.push(directory);
  const filePath = join(directory, 'opportunities.json');
  await writeFile(filePath, '[]', 'utf8');
  return filePath;
}

function validInput(): PublishOpportunityInput {
  return {
    title: 'تنظيم فعالية تطوعية',
    organization_name: 'فريق المبادرات',
    description: 'المساعدة في تنظيم فعالية مجتمعية.',
    required_volunteers: 5,
    location: 'الرياض',
    is_remote: false,
    organization_contact: 'contact@example.org',
    start_date: '2026-12-20',
    end_date: '2026-12-21',
  };
}

afterEach(async () => {
  await Promise.all(temporaryDirectories.splice(0).map((directory) => rm(directory, {
    recursive: true,
    force: true,
  })));
});

describe('publish opportunity', () => {
  it('stores a valid opportunity and returns a one-time management link', async () => {
    const filePath = await createTemporaryFilePath();
    const result = await publishOpportunity(validInput(), filePath);
    const records: Array<Record<string, unknown>> = JSON.parse(await readFile(filePath, 'utf8'));
    const managementToken = new URL(result.management_url, 'http://localhost').searchParams.get('token');

    if (managementToken === null) {
      throw new Error('The management link must contain its token.');
    }

    expect(result.opportunity).toMatchObject({
      title: 'تنظيم فعالية تطوعية',
      status: 'available',
    });
    expect(result.opportunity).not.toHaveProperty('organization_contact');
    expect(result.opportunity).not.toHaveProperty('management_token_hash');
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({
      organization_contact: 'contact@example.org',
      management_token_hash: createHash('sha256').update(managementToken).digest('hex'),
      status: 'available',
    });
    expect(records[0]).not.toHaveProperty('management_token');
  });

  it('accepts a remote opportunity without a location and omitted dates', async () => {
    const filePath = await createTemporaryFilePath();
    const input = {
      ...validInput(),
      location: '',
      is_remote: true,
      start_date: null,
      end_date: null,
    };

    const result = await publishOpportunity(input, filePath);

    expect(result.opportunity).toMatchObject({
      location: '',
      is_remote: true,
      start_date: null,
      end_date: null,
    });
  });

  it.each([
    [{ ...validInput(), title: '   ' }, 'اسم الفرصة'],
    [{ ...validInput(), required_volunteers: 0 }, 'العدد المطلوب'],
    [{ ...validInput(), is_remote: false, location: '  ' }, 'الموقع'],
    [{ ...validInput(), start_date: '2026-02-30' }, 'تاريخ البداية'],
    [{ ...validInput(), start_date: '2026-12-22', end_date: '2026-12-21' }, 'تاريخ النهاية'],
  ])('rejects invalid input without writing it', async (input, message) => {
    const filePath = await createTemporaryFilePath();

    await expect(publishOpportunity(input, filePath))
      .rejects.toThrow(message);
    await expect(readFile(filePath, 'utf8')).resolves.toBe('[]');
  });
});
