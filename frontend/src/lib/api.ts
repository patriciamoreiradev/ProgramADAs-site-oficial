import type {
  AdminUser,
  AffiliationItem,
  CmsSection,
  EventItem,
  EventParticipant,
  MemberAdmin,
  MemberPublic,
  PostItem,
  PublicStats,
  TokenResponse,
} from "../types";

const API_BASE = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");
const TOKEN_KEY = "programadas_admin_token";

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

async function request<T>(path: string, options: RequestInit = {}, auth = false): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has("Content-Type") && options.body && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (auth) {
    const token = getStoredToken();
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let detail = `Erro ${res.status}`;
    try {
      const errBody = await res.json();
      if (errBody?.detail) {
        detail = typeof errBody.detail === "string" ? errBody.detail : JSON.stringify(errBody.detail);
      }
    } catch {
      // keep status text
    }
    throw new Error(detail);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}

export const api = {
  // Público
  getStats: () => request<PublicStats>("/stats"),
  getCms: () => request<CmsSection[]>("/cms"),
  getPosts: () => request<PostItem[]>("/posts"),
  getEvents: () => request<EventItem[]>("/events"),
  getMembers: () => request<MemberPublic[]>("/members"),

  // Auth
  login: (email: string, password: string) =>
    request<TokenResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  me: () => request<AdminUser>("/auth/me", {}, true),

  // Admin: Members
  adminListMembers: () => request<MemberAdmin[]>("/admin/members", {}, true),
  adminCreateMember: (payload: Record<string, unknown>) =>
    request<MemberAdmin>("/admin/members", { method: "POST", body: JSON.stringify(payload) }, true),
  adminUpdateMember: (id: number, payload: Record<string, unknown>) =>
    request<MemberAdmin>(`/admin/members/${id}`, { method: "PUT", body: JSON.stringify(payload) }, true),
  adminDeleteMember: (id: number) =>
    request<void>(`/admin/members/${id}`, { method: "DELETE" }, true),

  // Admin: Affiliations
  adminListAffiliations: () => request<AffiliationItem[]>("/admin/affiliations", {}, true),
  adminCreateAffiliation: (payload: Record<string, unknown>) =>
    request<AffiliationItem>("/admin/affiliations", { method: "POST", body: JSON.stringify(payload) }, true),
  adminCloseAffiliation: (id: number, end_date: string) =>
    request<AffiliationItem>(
      `/admin/affiliations/${id}/close`,
      { method: "PATCH", body: JSON.stringify({ end_date }) },
      true,
    ),
  adminDeleteAffiliation: (id: number) =>
    request<void>(`/admin/affiliations/${id}`, { method: "DELETE" }, true),

  // Admin: Events
  adminListEvents: () => request<EventItem[]>("/admin/events", {}, true),
  adminCreateEvent: (payload: Record<string, unknown>) =>
    request<EventItem>("/admin/events", { method: "POST", body: JSON.stringify(payload) }, true),
  adminUpdateEvent: (id: number, payload: Record<string, unknown>) =>
    request<EventItem>(`/admin/events/${id}`, { method: "PUT", body: JSON.stringify(payload) }, true),
  adminDeleteEvent: (id: number) =>
    request<void>(`/admin/events/${id}`, { method: "DELETE" }, true),
  adminListEventParticipants: (eventId: number) =>
    request<EventParticipant[]>(`/admin/events/${eventId}/participants`, {}, true),
  adminAddEventParticipant: (eventId: number, payload: Record<string, unknown>) =>
    request<EventParticipant>(
      `/admin/events/${eventId}/participants`,
      { method: "POST", body: JSON.stringify(payload) },
      true,
    ),
  adminRemoveEventParticipant: (eventId: number, memberId: number) =>
    request<void>(`/admin/events/${eventId}/participants/${memberId}`, { method: "DELETE" }, true),

  // Admin: CMS & Posts
  adminListCms: () => request<CmsSection[]>("/admin/cms", {}, true),
  adminUpdateCms: (sectionKey: string, payload: Record<string, unknown>) =>
    request<CmsSection>(`/admin/cms/${sectionKey}`, { method: "PUT", body: JSON.stringify(payload) }, true),
  adminListPosts: () => request<PostItem[]>("/admin/posts", {}, true),
  adminCreatePost: (payload: Record<string, unknown>) =>
    request<PostItem>("/admin/posts", { method: "POST", body: JSON.stringify(payload) }, true),
  adminUpdatePost: (id: number, payload: Record<string, unknown>) =>
    request<PostItem>(`/admin/posts/${id}`, { method: "PUT", body: JSON.stringify(payload) }, true),
  adminDeletePost: (id: number) =>
    request<void>(`/admin/posts/${id}`, { method: "DELETE" }, true),

  // Export CSV com JWT
  downloadCsv: async (endpoint: "/admin/export/affiliations.csv" | "/admin/export/event-participants.csv", filename: string) => {
    const token = getStoredToken();
    const res = await fetch(`${API_BASE}${endpoint}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      throw new Error(`Falha ao exportar CSV (${res.status})`);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },
};
