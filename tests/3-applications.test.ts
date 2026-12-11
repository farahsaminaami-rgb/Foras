import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  cancelApplication,
  getApplicationStatus,
  submitApplication,
} from '../server/services/applications';

const temporaryDirectories: string[] = [];
const managementToken = 'm'.repeat(64);

async function createStore(requiredVolunteers = 1) {
  const directory = await mkdtemp(join(tmpdir(), 'volunteer-applications-'));
  temporaryDirectories.push(directory);
  const paths = {
    opportunitiesFile: join(directory, 'opportunities.json'),
    applicationsFile: join(directory, 'applications.json'),
  };

  await writeFile(paths.opportunitiesFile, JSON.stringify([{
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
    status: 'available',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  }]), 'utf8');
  await writeFile(paths.applicationsFile, '[]', 'utf8');

  return paths;
}

function applicationInput(overrides: Record<string, unknown> = {}) {
  return {
    full_name: 'متطوع تجريبي',
    email: 'Volunteer@example.org',
    whatsapp_number: '+966 50 123 4567',
    bio_or_skills: 'تنظيم الفعاليات',
    ...overrides,
  };
}

afterEach(async () => {
  await Promise.all(temporaryDirectories.splice(0).map((directory) => rm(directory, {
    recursive: true,
    force: true,
  })));
});

describe('volunteer applications', () => {
  it('confirms an application, completes the opportunity, and returns a private tracking link', async () => {
    const paths = await createStore();
    const result = await submitApplication('opportunity-1', applicationInput(), paths);
    const opportunities: Array<Record<string, unknown>> = JSON.parse(
      await readFile(paths.opportunitiesFile, 'utf8'),
    );
    const applications: Array<Record<string, unknown>> = JSON.parse(
      await readFile(paths.applicationsFile, 'utf8'),
    );
    const token = new URL(result.tracking_url, 'http://localhost').searchParams.get('token');

    expect(result.status).toBe('confirmed');
    expect(result.tracking_url).toMatch(/^\/applications\/[^?]+\?token=/);
    expect(opportunities[0].status).toBe('completed');
    expect(applications).toHaveLength(1);
    if (!token) {
      throw new Error('The tracking URL must include its token.');
    }

    expect(applications[0]).toMatchObject({
      email: 'volunteer@example.org',
      whatsapp_number: '966501234567',
      status: 'confirmed',
      cancellation_token_hash: createHash('sha256').update(token).digest('hex'),
    });
    expect(result).not.toHaveProperty('email');
    expect(result).not.toHaveProperty('whatsapp_number');
  });

  it('serializes concurrent submissions so capacity cannot be exceeded', async () => {
    const paths = await createStore(1);
    const results = await Promise.allSettled([
      submitApplication('opportunity-1', applicationInput({ email: 'one@example.org' }), paths),
      submitApplication('opportunity-1', applicationInput({ email: 'two@example.org' }), paths),
    ]);
    const applications: Array<Record<string, unknown>> = JSON.parse(
      await readFile(paths.applicationsFile, 'utf8'),
    );

    expect(results.filter(({ status }) => status === 'fulfilled')).toHaveLength(1);
    expect(results.filter(({ status }) => status === 'rejected')).toHaveLength(1);
    expect(applications.filter(({ status }) => status === 'confirmed')).toHaveLength(1);
  });

  it('rejects duplicate email or phone values after normalization', async () => {
    const paths = await createStore(3);
    await submitApplication('opportunity-1', applicationInput(), paths);

    await expect(submitApplication(
      'opportunity-1',
      applicationInput({ email: ' volunteer@EXAMPLE.org ' }),
      paths,
    )).rejects.toThrow('طلب مؤكد');
    await expect(submitApplication(
      'opportunity-1',
      applicationInput({ email: 'other@example.org', whatsapp_number: '966 (50) 123-4567' }),
      paths,
    )).rejects.toThrow('طلب مؤكد');
  });

  it('does not reserve a seat for a closed opportunity or a bad cancellation token', async () => {
    const paths = await createStore();
    const submitted = await submitApplication('opportunity-1', applicationInput(), paths);
    const parsedUrl = new URL(submitted.tracking_url, 'http://localhost');
    const applicationId = parsedUrl.pathname.split('/').pop()!;
    const opportunities: Array<Record<string, unknown>> = JSON.parse(
      await readFile(paths.opportunitiesFile, 'utf8'),
    );
    await writeFile(paths.opportunitiesFile, JSON.stringify(
      opportunities.map((opportunity) => ({ ...opportunity, status: 'closed' })),
    ), 'utf8');

    await expect(cancelApplication(applicationId, 'invalid-token', paths))
      .rejects.toThrow('رابط إلغاء');
    await expect(submitApplication(
      'opportunity-1',
      applicationInput({ email: 'new@example.org', whatsapp_number: '9665012345678' }),
      paths,
    )).rejects.toThrow('مغلقة');

    const applications: Array<Record<string, unknown>> = JSON.parse(
      await readFile(paths.applicationsFile, 'utf8'),
    );
    expect(applications).toHaveLength(1);
    expect(applications[0].status).toBe('confirmed');
  });

  it('returns request status and cancels once, releasing a completed seat', async () => {
    const paths = await createStore();
    const submitted = await submitApplication('opportunity-1', applicationInput(), paths);
    const parsedUrl = new URL(submitted.tracking_url, 'http://localhost');
    const token = parsedUrl.searchParams.get('token');

    if (!token) {
      throw new Error('The tracking URL must include its token.');
    }

    const applicationId = parsedUrl.pathname.split('/').pop();
    if (!applicationId) {
      throw new Error('The tracking URL must include an application ID.');
    }
    const status = await getApplicationStatus(applicationId, token, paths);
    const cancelled = await cancelApplication(applicationId, token, paths);
    const repeated = await cancelApplication(applicationId, token, paths);
    const opportunities: Array<Record<string, unknown>> = JSON.parse(
      await readFile(paths.opportunitiesFile, 'utf8'),
    );
    const applications: Array<Record<string, unknown>> = JSON.parse(
      await readFile(paths.applicationsFile, 'utf8'),
    );

    expect(status.application.status).toBe('confirmed');
    expect(status.application).not.toHaveProperty('email');
    expect(status.application).not.toHaveProperty('whatsapp_number');
    expect(cancelled.status).toBe('cancelled');
    expect(cancelled.changed).toBe(true);
    expect(repeated.status).toBe('cancelled');
    expect(repeated.changed).toBe(false);
    expect(opportunities[0].status).toBe('available');
    expect(applications).toHaveLength(1);
    expect(applications[0].status).toBe('cancelled');
  });

  it('allows a new application after the previous application was cancelled', async () => {
    const paths = await createStore(2);
    const first = await submitApplication('opportunity-1', applicationInput(), paths);
    const trackingUrl = new URL(first.tracking_url, 'http://localhost');
    const firstId = trackingUrl.pathname.split('/').pop();
    const token = trackingUrl.searchParams.get('token');

    if (!firstId || !token) {
      throw new Error('The tracking URL must contain the application ID and token.');
    }

    await cancelApplication(firstId, token, paths);
    const second = await submitApplication('opportunity-1', applicationInput(), paths);

    expect(second.status).toBe('confirmed');
    expect(second.application_id).not.toBe(first.application_id);
  });

  it('rejects malformed contact details without creating an application', async () => {
    const paths = await createStore();

    await expect(submitApplication(
      'opportunity-1',
      applicationInput({ email: 'not-an-email' }),
      paths,
    )).rejects.toThrow('البريد');
    await expect(readFile(paths.applicationsFile, 'utf8')).resolves.toBe('[]');
  });
});
