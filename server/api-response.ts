export function apiNotFound() {
  return Response.json({ error: 'API not found.' }, { status: 404 });
}

export async function handleApiRequest(handler: () => Response | Promise<Response>) {
  try {
    return await handler();
  } catch (error) {
    console.error(error);
    return Response.json({ error: 'The catalog could not complete the request.' }, { status: 500 });
  }
}
