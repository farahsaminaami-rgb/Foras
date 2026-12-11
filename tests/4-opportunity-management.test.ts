import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  deleteManagedOpportunity,
  getManagedOpportunity,
  updateManagedOpportunity,
} from '../server/services/opportunity-management';

const managementToken = 'm'.repeat(64);
const temporaryDirectories: string[] = [];

async function createStore(requiredVolunteers = 3, status = 'available') {
  const directory = await mkdtemp(join(tmpdir(), 'volunteer-management-'));
  temporaryDirectories.push(directory);
  const paths = {
    opportunitiesFile: join(directory, 'opportunities.json'),
    applicationsFile: join(directory, 'applications.json'),
  };
  const opportunity = {
    id: 'opportunity-1',
    title: 'فرصة تطوعية',
    organization_name: 'جهة تطوعية',
    description: 'وصف الفرصة',
    required_volunteers: requiredVolunteers,
    location: 'الرياض',
    is_remote: false,
    organization_contact: 'private-contact',
    management_token_hash: createHash('sha256').update(managementToken).digest('hex'),
    start_date: null,
    end_date: null,
    status,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  };

  await writeFile(paths.opportunitiesFile, JSON.stringify([opportunity]), 'utf8');
  await writeFile(paths.applicationsFile, JSON.stringify([{
    id: 'application-1',
    opportunity_id: 'opportunity-1',
    full_name: 'متطوع تجريبي',
    email: 'volunteer@example.org',
    whatsapp_number: '966501234567',
    bio_or_skills: 'مهارات تنظيمية',
    status: 'confirmed',
    cancellation_token_hash: createHash('sha256').update('c'.repeat(64)).digest('hex'),
    created_at: '2026-01-02T00:00:00.000Z',
    updated_at: '2026-01-02T00:00:00.000Z',
  }]), 'utf8');

  return paths;
}

afterEach(async () => {
  await Promise.all(temporaryDirectories.splice(0).map((directory) => rm(directory, {
    recursive: true,
    force: true,
  })));
});

describe('private opportunity management', () => {
  it('requires the secret token and reveals applicant details only to its holder', async () => {
    const paths = await createStore();

    await expect(getManagedOpportunity('opportunity-1', 'invalid-token', paths))
      .rejects.toThrow('رابط إدارة');

    const result = await getManagedOpportunity('opportunity-1', managementToken, paths);

    expect(result.opportunity.organization_contact).toBe('private-contact');
    expect(result.applications[0]).toMatchObject({
      full_name: 'متطوع تجريبي',
      email: 'volunteer@example.org',
      whatsapp_number: '966501234567',
    });
    expect(result).not.toHaveProperty('management_token_hash');
    expect(result.applications[0]).not.toHaveProperty('cancellation_token_hash');
  });

  it('supports editing, closing, and reopening while keeping capacity consistent', async () => {
    const paths = await createStore();
    const updated = await updateManagedOpportunity(
      'opportunity-1',
      managementToken,
      {
        title: 'فرصة محدثة',
        organization_name: 'جهة تطوعية',
        description: 'وصف محدث',
        required_volunteers: 4,
        location: 'جدة',
        is_remote: false,
        organization_contact: 'new-contact',
        start_date: null,
        end_date: null,
      },
      paths,
    );
    const closed = await updateManagedOpportunity(
      'opportunity-1',
      managementToken,
      { status: 'closed' },
      paths,
    );
    const reopened = await updateManagedOpportunity(
      'opportunity-1',
      managementToken,
      { status: 'available' },
      paths,
    );

    expect(updated.opportunity.title).toBe('فرصة محدثة');
    expect(closed.opportunity.status).toBe('closed');
    expect(reopened.opportunity.status).toBe('available');
  });

  it('does not reopen a closed opportunity when confirmed applications fill its capacity', async () => {
    const paths = await createStore(1, 'closed');

    await expect(updateManagedOpportunity(
      'opportunity-1',
      managementToken,
      { status: 'available' },
      paths,
    )).rejects.toThrow('مكتملة');
  });

  it('does not increase capacity to reopen an already completed opportunity', async () => {
    const paths = await createStore(1, 'completed');

    await expect(updateManagedOpportunity(
      'opportunity-1',
      managementToken,
      {
        title: 'فرصة تطوعية',
        organization_name: 'جهة تطوعية',
        description: 'وصف الفرصة',
        required_volunteers: 2,
        location: 'الرياض',
        is_remote: false,
        organization_contact: 'private-contact',
        start_date: null,
        end_date: null,
      },
      paths,
    )).rejects.toThrow('مكتملة');
  });

  it('deletes an opportunity together with all associated applicant records', async () => {
    const paths = await createStore();

    await deleteManagedOpportunity('opportunity-1', managementToken, paths);

    await expect(readFile(paths.opportunitiesFile, 'utf8')).resolves.toBe('[]');
    await expect(readFile(paths.applicationsFile, 'utf8')).resolves.toBe('[]');
  });
});
