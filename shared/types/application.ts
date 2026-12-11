import type { PublicOpportunity } from './opportunity';

export type ApplicationStatus = 'confirmed' | 'cancelled';

export interface SubmitApplicationInput {
  full_name: string;
  email: string;
  whatsapp_number: string;
  bio_or_skills: string | null;
}

export interface PrivateApplication {
  id: string;
  opportunity_id: string;
  full_name: string;
  email: string;
  whatsapp_number: string;
  bio_or_skills: string | null;
  status: ApplicationStatus;
  created_at: string;
  updated_at: string;
}

export interface SubmittedApplication {
  application_id: string;
  status: 'confirmed';
  tracking_url: string;
  remaining_volunteers: number;
  opportunity_status: 'available' | 'completed';
}

export interface ApplicationStatusResult {
  application: Pick<PrivateApplication, 'id' | 'full_name' | 'status'>;
  opportunity: Pick<PublicOpportunity, 'id' | 'title'> & {
    status: 'available' | 'completed' | 'closed';
  };
}

export interface ManagedOpportunity extends Omit<PublicOpportunity, 'status'> {
  organization_contact: string;
  created_at: string;
  updated_at: string;
  status: 'available' | 'completed' | 'closed';
}

export interface ManagedOpportunityResult {
  opportunity: ManagedOpportunity;
  applications: PrivateApplication[];
}
