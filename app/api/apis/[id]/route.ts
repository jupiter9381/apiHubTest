import { readApiRequest } from '../../../../server/api-input.ts';
import { apiNotFound, handleApiRequest } from '../../../../server/api-response.ts';
import { findApi, removeApi, updateApi } from '../../../../server/catalog.ts';

type ApiRouteContext = { params: Promise<{ id: string }> };

export function GET(_request: Request, { params }: ApiRouteContext) {
  return handleApiRequest(async () => {
    const { id } = await params;
    const api = findApi(id);
    return api ? Response.json(api) : apiNotFound();
  });
}

export function PUT(request: Request, { params }: ApiRouteContext) {
  return handleApiRequest(async () => {
    const { id } = await params;
    if (!findApi(id)) return apiNotFound();

    const input = await readApiRequest(request);
    if ('error' in input) return Response.json({ error: input.error }, { status: 400 });

    const api = updateApi(id, input.api);
    return api ? Response.json(api) : apiNotFound();
  });
}

export function DELETE(_request: Request, { params }: ApiRouteContext) {
  return handleApiRequest(async () => {
    const { id } = await params;
    return removeApi(id) ? new Response(null, { status: 204 }) : apiNotFound();
  });
}
