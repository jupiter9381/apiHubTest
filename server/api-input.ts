import { httpMethods } from '../shared/http-methods.js';
import type { ApiInput, Endpoint, HttpMethod } from '../src/types.ts';

type ApiInputResult = { api: ApiInput } | { error: string };

function readFields(value: unknown): Record<string, unknown> {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

function trimText(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

function isHttpMethod(value: string): value is HttpMethod {
  return httpMethods.some((method) => method === value);
}

function readApiInput(body: unknown): ApiInputResult {
  const fields = readFields(body);
  const name = trimText(fields.name);
  const category = trimText(fields.category);
  const description = trimText(fields.description);
  const internal = fields.internal;

  if (!name || !category || !description) {
    return { error: 'API name, category, and description are required.' };
  }

  if (typeof internal !== 'boolean' || !Array.isArray(fields.endpoints)) {
    return { error: 'Provide a visibility value and an array of endpoints.' };
  }

  const endpoints: Endpoint[] = [];
  const endpointKeys = new Set<string>();

  for (const [index, value] of fields.endpoints.entries()) {
    const endpoint = readFields(value);
    const method = trimText(endpoint.method).toUpperCase();
    const path = trimText(endpoint.path);
    const summary = trimText(endpoint.summary);

    if (!isHttpMethod(method) || !path.startsWith('/') || !summary) {
      return { error: `Endpoint ${index + 1} needs an HTTP method, a path starting with /, and a summary.` };
    }

    const key = `${method} ${path}`;
    if (endpointKeys.has(key)) {
      return { error: `Endpoint ${index + 1} repeats ${key}.` };
    }

    endpointKeys.add(key);
    endpoints.push({ method, path, summary });
  }

  return { api: { name, category, description, internal, endpoints } };
}

export async function readApiRequest(request: Request): Promise<ApiInputResult> {
  const contentType = request.headers.get('content-type')?.split(';', 1)[0].trim().toLowerCase();
  if (contentType !== 'application/json') {
    return { error: 'Use application/json for the request body.' };
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return { error: 'Request body must be valid JSON.' };
  }
  return readApiInput(body);
}
