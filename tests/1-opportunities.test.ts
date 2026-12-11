import { describe, expect, it } from 'vitest';
import {
  getPublicOpportunities,
  getPublicOpportunitiesFromRecords,
  type StoredOpportunity,
} from '../server/repositories/opportunities';
import { filterOpportunities } from '../app/utils/filter-opportunities';
import type { PublicOpportunity } from '../shared/types/opportunity';

function opportunity(status: StoredOpportunity['status']): StoredOpportunity {
  return {
    id: `opportunity-${status}`,
    title: 'فرصة تطوعية',
    organization_name: 'جهة تطوعية',
    description: 'وصف الفرصة',
    required_volunteers: 4,
    location: 'الرياض',
    is_remote: false,
    organization_contact: 'private-contact',
    management_token_hash: 'private-token-hash',
    start_date: null,
    end_date: null,
    status,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  };
}

function publicOpportunity(
  id: string,
  title: string,
  organization_name: string,
  description: string,
  location: string,
  is_remote: boolean,
): PublicOpportunity {
  return {
    id,
    title,
    organization_name,
    description,
    required_volunteers: 4,
    location,
    is_remote,
    start_date: null,
    end_date: null,
    status: 'available',
    confirmed_volunteers: 0,
    remaining_volunteers: 4,
  };
}

describe('public opportunities', () => {
  it('loads four valid, public seed opportunities with mixed locations', async () => {
    const result = await getPublicOpportunities();

    expect(result).toHaveLength(4);
    expect(result.filter(({ is_remote }) => is_remote)).toHaveLength(1);
    expect(result.every(({ remaining_volunteers }) => remaining_volunteers > 0)).toBe(true);
    expect(result[0]).not.toHaveProperty('organization_contact');
    expect(result[0]).not.toHaveProperty('management_token_hash');
  });

  it('returns only available opportunities and excludes private fields', () => {
    const result = getPublicOpportunitiesFromRecords([
      opportunity('available'),
      opportunity('completed'),
      opportunity('closed'),
    ], [
      { opportunity_id: 'opportunity-available', status: 'confirmed' },
      { opportunity_id: 'opportunity-available', status: 'confirmed' },
      { opportunity_id: 'opportunity-available', status: 'cancelled' },
    ]);

    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({
      id: 'opportunity-available',
      title: 'فرصة تطوعية',
      organization_name: 'جهة تطوعية',
      description: 'وصف الفرصة',
      required_volunteers: 4,
      location: 'الرياض',
      is_remote: false,
      start_date: null,
      end_date: null,
      status: 'available',
      confirmed_volunteers: 2,
      remaining_volunteers: 2,
    });
    expect(result[0]).not.toHaveProperty('organization_contact');
    expect(result[0]).not.toHaveProperty('management_token');
  });

  it('searches public text fields without case or surrounding-space sensitivity', () => {
    const opportunities = [
      publicOpportunity('1', 'Beach cleanup', 'Green Team', 'Clean the shore', 'Jeddah', false),
      publicOpportunity('2', 'Remote mentoring', 'Learning Hub', 'Support students', '', true),
    ];

    expect(filterOpportunities(opportunities, '  JEDDAH ', 'all').map(({ id }) => id)).toEqual(['1']);
    expect(filterOpportunities(opportunities, 'MENTORING', 'all').map(({ id }) => id)).toEqual(['2']);
    expect(filterOpportunities(opportunities, 'missing', 'all')).toEqual([]);
  });

  it('filters opportunities by remote or in-person location', () => {
    const opportunities = [
      publicOpportunity('1', 'Beach cleanup', 'Green Team', 'Clean the shore', 'Jeddah', false),
      publicOpportunity('2', 'Remote mentoring', 'Learning Hub', 'Support students', '', true),
    ];

    expect(filterOpportunities(opportunities, '', 'remote').map(({ id }) => id)).toEqual(['2']);
    expect(filterOpportunities(opportunities, '', 'in-person').map(({ id }) => id)).toEqual(['1']);
  });
});
