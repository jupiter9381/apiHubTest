import { readApiRequest } from '../../../server/api-input.ts';
import { handleApiRequest } from '../../../server/api-response.ts';
import { addApi, listApis } from '../../../server/catalog.ts';

export function GET() {
  return handleApiRequest(() => Response.json(listApis()));
}

export function POST(request: Request) {
  return handleApiRequest(async () => {
    const input = await readApiRequest(request);
    if ('error' in input) return Response.json({ error: input.error }, { status: 400 });

    const api = addApi(input.api);
    return Response.json(api, { status: 201, headers: { Location: `/api/apis/${api.id}` } });
  });
}
