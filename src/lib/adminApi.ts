let getIdToken: (() => Promise<string>) | null = null;

export function setTokenProvider(provider: () => Promise<string>) {
  getIdToken = provider;
}

export async function authedFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const token = getIdToken ? await getIdToken() : null;
  return fetch(url, {
    ...options,
    headers: {
      ...(options.headers || {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      "Content-Type": "application/json",
    },
  });
}

export async function authedFetchJson<T>(url: string, options: RequestInit = {}): Promise<T> {
  const res = await authedFetch(url, options);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

// ===== Admin API =====

export async function fetchAdminStats() {
  return authedFetchJson<any>("/api/admin/stats");
}

export async function fetchAdminHealth() {
  return authedFetchJson<any>("/api/admin/health");
}

export async function fetchAuditLogs(params: {
  page?: number;
  limit?: number;
  search?: string;
  action?: string;
  resource?: string;
}) {
  const qs = new URLSearchParams();
  if (params.page) qs.set("page", String(params.page));
  if (params.limit) qs.set("limit", String(params.limit));
  if (params.search) qs.set("search", params.search);
  if (params.action) qs.set("action", params.action);
  if (params.resource) qs.set("resource", params.resource);
  return authedFetchJson<{ items: any[]; total: number; page: number; limit: number; pages: number }>(
    `/api/admin/audit-logs?${qs.toString()}`
  );
}

export async function fetchAdminRoles() {
  return authedFetchJson<any[]>("/api/admin/rbac/roles");
}

export async function fetchAdminPermissions() {
  return authedFetchJson<any[]>("/api/admin/rbac/permissions");
}

export async function fetchAdminUsers() {
  return authedFetchJson<any[]>("/api/admin/rbac/users");
}

export async function createAdminRole(data: { name: string; description: string; is_super?: boolean; permissions?: string[] }) {
  return authedFetchJson<any>("/api/admin/rbac/roles", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateAdminRole(id: string, data: { name?: string; description?: string; is_super?: boolean; permissions?: string[] }) {
  return authedFetchJson<any>(`/api/admin/rbac/roles/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteAdminRole(id: string) {
  return authedFetchJson<any>(`/api/admin/rbac/roles/${id}`, {
    method: "DELETE",
  });
}

export async function assignRoleToUser(userId: string, roleId: string) {
  return authedFetchJson<any>(`/api/admin/rbac/users/${userId}/assign-role`, {
    method: "POST",
    body: JSON.stringify({ role_id: roleId }),
  });
}

export async function revokeRoleFromUser(userId: string, roleId: string) {
  return authedFetchJson<any>(`/api/admin/rbac/users/${userId}/revoke-role`, {
    method: "POST",
    body: JSON.stringify({ role_id: roleId }),
  });
}

export async function fetchSettings() {
  return authedFetchJson<any[]>("/api/admin/settings");
}

export async function updateSettings(data: { key: string; value: string; description?: string }) {
  return authedFetchJson<any>("/api/admin/settings", {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteSetting(key: string) {
  return authedFetchJson<any>(`/api/admin/settings/${key}`, {
    method: "DELETE",
  });
}

export async function fetchFeatureFlags() {
  return authedFetchJson<any[]>("/api/admin/feature-flags");
}

export async function updateFeatureFlag(key: string, data: { enabled?: boolean; description?: string }) {
  return authedFetchJson<any>(`/api/admin/feature-flags/${key}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function createFeatureFlag(data: { key: string; description?: string; enabled?: boolean }) {
  return authedFetchJson<any>("/api/admin/feature-flags", {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteFeatureFlag(key: string) {
  return authedFetchJson<any>(`/api/admin/feature-flags/${key}`, {
    method: "DELETE",
  });
}

export async function exportData(collection: string = "all") {
  return authedFetchJson<any>(`/api/admin/export?collection=${collection}`);
}

export async function importData(collection: string, data: any[], mode: "merge" | "replace") {
  return authedFetchJson<any>("/api/admin/import", {
    method: "POST",
    body: JSON.stringify({ collection, data, mode }),
  });
}

export async function sendBroadcast(message: string, type: string = "info") {
  return authedFetchJson<any>("/api/admin/broadcast", {
    method: "POST",
    body: JSON.stringify({ message, type }),
  });
}