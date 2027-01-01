export interface CmsSection {
  id: number;
  section_key: string;
  title: string;
  subtitle: string | null;
  body: string;
  cta_label: string | null;
  cta_url: string | null;
  image_url: string | null;
  metadata_json: Record<string, unknown>;
  is_visible: boolean;
  updated_at: string;
}

export interface PostItem {
  id: number;
  kind: "post" | "artigo" | "destaque";
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  author_label: string | null;
  venue: string | null;
  external_url: string | null;
  cover_image_url: string | null;
  published_at: string | null;
  is_featured: boolean;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface EventItem {
  id: number;
  title: string;
  slug: string;
  category: "oficina" | "palestra" | "desplugada" | "help_hour" | "evento";
  summary: string;
  description: string | null;
  event_date: string | null;
  location: string | null;
  image_url: string | null;
  registration_url: string | null;
  status: "agendado" | "realizado" | "cancelado";
  is_published: boolean;
  participants_count: number;
  created_at: string;
  updated_at: string;
}

export interface AffiliationItem {
  id: number;
  member_id: number;
  member_name: string | null;
  role_type: "voluntaria" | "bolsista" | "docente";
  semester: string;
  start_date: string;
  end_date: string | null;
  scholarship_source: string | null;
  notes: string | null;
  duration_days: number;
  is_active: boolean;
}

export interface MemberPublic {
  id: number;
  full_name: string;
  course: string | null;
  member_type: "aluna" | "egressa" | "docente" | "colaboradora";
  bio: string | null;
  photo_url: string | null;
  linkedin_url: string | null;
  github_url: string | null;
  total_days: number;
  total_duration_label: string;
  is_currently_active: boolean;
  role_types: string[];
  first_start_date: string | null;
}

export interface MemberAdmin extends MemberPublic {
  email: string | null;
  is_public: boolean;
  raw_affiliation_days: number;
  affiliations: AffiliationItem[];
}

export interface EventParticipant {
  id: number;
  event_id: number;
  member_id: number;
  member_name: string;
  member_type: string;
  attendance_role: "participante" | "organizadora" | "ministrante" | "palestrante";
  notes: string | null;
  registered_at: string;
}

export interface PublicStats {
  total_members: number;
  active_members: number;
  total_egressas: number;
  total_docentes: number;
  active_affiliations: number;
  total_events: number;
  realized_events: number;
  total_posts: number;
  total_articles: number;
  total_participations: number;
  founded_year: number;
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: string;
  is_active: boolean;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: AdminUser;
}
