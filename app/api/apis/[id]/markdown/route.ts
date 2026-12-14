import { formatApiMarkdown } from '../../../../../server/api-markdown.ts';
import { apiNotFound, handleApiRequest } from '../../../../../server/api-response.ts';
import { findApi } from '../../../../../server/catalog.ts';

export function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handleApiRequest(async () => {
    const { id } = await params;
    const api = findApi(id);
    if (!api) return apiNotFound();

    return new Response(formatApiMarkdown(api), {
      headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
    });
  });
}
