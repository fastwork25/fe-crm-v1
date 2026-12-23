export interface User {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  roles: string[];
  permissions: string[];
}

export interface AuthResponse {
  success: boolean;
  message: string;
  data: {
    user: User;
    access_token: string;
    supabase_access_token?: string;
    expires_at?: number;
  };
}

export interface Role {
  id: string;
  name: string;
  description: string | null;
  is_system: boolean;
  created_at: string;
  updated_at: string;
  permissions?: Permission[];
}

export interface Permission {
  id: string;
  key: string;
  description: string | null;
  group_name: string | null;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  errors?: Record<string, string[]>;
}

export interface ContactLabel {
  id: string;
  name: string;
  color: string;
  created_at: string;
  updated_at: string;
}

export interface ContactOwner {
  id: string;
  full_name: string | null;
}

export interface Contact {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  company: string | null;
  notes: string | null;
  created_by: string | null;
  owner_id: string | null;
  owner?: ContactOwner | null;
  created_at: string;
  updated_at: string;
  labels?: ContactLabel[];
}

export interface ContactListResponse {
  success: boolean;
  data: Contact[];
  total: number;
  page: number;
  limit: number;
}

export interface Pipeline {
  id: string;
  name: string;
  stages: PipelineStage[];
}

export interface PipelineStage {
  id: string;
  pipeline_id: string;
  name: string;
  position: number;
  outcome: "open" | "won" | "lost";
}

export interface Deal {
  id: string;
  contact_id: string;
  stage_id: string;
  owner_id: string | null;
  title: string;
  value: number;
  status: "open" | "won" | "lost";
  expected_close_date: string | null;
  closed_at: string | null;
  contact?: { id: string; name: string; phone: string; company: string | null } | null;
  owner?: ContactOwner | null;
}

export type ActivityType = "note" | "call" | "meeting" | "task";

export interface Activity {
  id: string;
  type: ActivityType;
  subject: string;
  body: string | null;
  contact_id: string;
  deal_id: string | null;
  owner_id: string | null;
  created_by: string | null;
  due_at: string | null;
  completed_at: string | null;
  created_at: string;
  contact?: { id: string; name: string; phone: string } | null;
  deal?: { id: string; title: string } | null;
  owner?: ContactOwner | null;
}

export interface Company {
  id: string;
  name: string;
  industry: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  address: string | null;
  notes: string | null;
  contact_count?: number;
}

export interface StageHistory {
  id: number;
  from_stage_name: string | null;
  to_stage_name: string;
  changed_at: string;
  days_in_stage: number;
  changed_by_user?: ContactOwner | null;
}
