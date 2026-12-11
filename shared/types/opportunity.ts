export interface PublicOpportunity {
  id: string;
  title: string;
  organization_name: string;
  description: string;
  required_volunteers: number;
  location: string;
  is_remote: boolean;
  start_date: string | null;
  end_date: string | null;
  status: 'available' | 'completed';
  confirmed_volunteers: number;
  remaining_volunteers: number;
}

export interface PublishOpportunityInput {
  title: string;
  organization_name: string;
  description: string;
  required_volunteers: number;
  location: string;
  is_remote: boolean;
  organization_contact: string;
  start_date: string | null;
  end_date: string | null;
}

export interface PublishedOpportunity {
  opportunity: PublicOpportunity;
  management_url: string;
}
