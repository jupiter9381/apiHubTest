import type { ApiDetails, ApiInput } from './types';

const catalogUrl = '/api/apis';

function apiUrl(id: string) {
  return `${catalogUrl}/${encodeURIComponent(id)}`;
}

async function sendRequest(url: string, options?: RequestInit) {
  const response = await fetch(url, options);
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.error ?? `Request failed (${response.status}).`);
  }
  return response;
}

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await sendRequest(url, options);
  return response.json();
}

export function getApi(id: string, signal: AbortSignal) {
  return requestJson<ApiDetails>(apiUrl(id), { signal });
}

export function apiMarkdownUrl(id: string) {
  return `${apiUrl(id)}/markdown`;
}

export function saveApi(api: ApiInput, id?: string) {
  return requestJson<ApiDetails>(id ? apiUrl(id) : catalogUrl, {
    method: id ? 'PUT' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(api),
  });
}

export async function deleteApi(id: string) {
  await sendRequest(apiUrl(id), { method: 'DELETE' });
}
