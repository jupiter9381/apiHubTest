import type { httpMethods } from '../shared/http-methods.js';

export type HttpMethod = (typeof httpMethods)[number];

export interface Endpoint {
  method: HttpMethod;
  path: string;
  summary: string;
}

export interface ApiInput {
  name: string;
  category: string;
  description: string;
  internal: boolean;
  endpoints: Endpoint[];
}

export interface ApiDetails extends ApiInput {
  id: string;
}

export interface ApiSummary extends Omit<ApiDetails, 'endpoints'> {
  endpointCount: number;
}

export function toApiSummary({ endpoints, ...api }: ApiDetails): ApiSummary {
  return { ...api, endpointCount: endpoints.length };
}
