import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { GET as getApis, POST as postApi } from '../app/api/apis/route.ts';
import { GET as getApi, PUT as putApi, DELETE as deleteApi } from '../app/api/apis/[id]/route.ts';
import { GET as getMarkdown } from '../app/api/apis/[id]/markdown/route.ts';

const catalogUrl = 'http://localhost:3000/api/apis';

const exampleApi = {
  name: 'Inventory',
  category: 'Data',
  description: 'Browse warehouse inventory.',
  internal: false,
  endpoints: [{ method: 'GET', path: '/inventory', summary: 'List inventory' }],
};

async function useTemporaryCatalog(t) {
  const directory = await mkdtemp(join(tmpdir(), 'apihub-test-'));
  const dataFile = join(directory, 'catalog.json');
  const previousFile = process.env.APIHUB_DATA_FILE;
  process.env.APIHUB_DATA_FILE = dataFile;
  t.after(async () => {
    if (previousFile === undefined) delete process.env.APIHUB_DATA_FILE;
    else process.env.APIHUB_DATA_FILE = previousFile;
    await rm(dataFile, { force: true });
    await rm(`${dataFile}.tmp`, { force: true });
    await rmdir(directory);
  });
  return dataFile;
}

function routeContext(id) {
  return { params: Promise.resolve({ id }) };
}

function jsonRequest(url, method, body) {
  return new Request(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

test('lists the supplied APIs and serves the original endpoint details', async (t) => {
  await useTemporaryCatalog(t);
  const seed = JSON.parse(await readFile(new URL('../data/apis.json', import.meta.url), 'utf8'));

  const response = await getApis();
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), seed.map(({ endpoints, ...api }) => ({
    ...api, endpointCount: endpoints.length,
  })));

  const original = seed.find((api) => api.id === 'audit-log');
  const details = await getApi(new Request(`${catalogUrl}/${original.id}`), routeContext(original.id));
  assert.equal(details.status, 200);
  assert.deepEqual(await details.json(), original);
  assert.equal((await getApi(new Request(`${catalogUrl}/missing-api`), routeContext('missing-api'))).status, 404);
});

test('creates, edits, deletes, and saves catalog changes to disk', async (t) => {
  const dataFile = await useTemporaryCatalog(t);

  const created = await postApi(jsonRequest(catalogUrl, 'POST', exampleApi));
  assert.equal(created.status, 201);
  const { id } = await created.json();
  assert.ok(id);
  assert.equal(created.headers.get('location'), `/api/apis/${id}`);
  const url = `${catalogUrl}/${id}`;
  const context = routeContext(id);
  assert.deepEqual(await (await getApi(new Request(url), context)).json(), { id, ...exampleApi });

  const updated = {
    ...exampleApi,
    name: 'Warehouse Inventory',
    internal: true,
    endpoints: [{ method: 'POST', path: '/inventory', summary: 'Add an item' }],
  };
  const edit = await putApi(jsonRequest(url, 'PUT', { ...updated, id: 'replace-me' }), context);
  assert.equal(edit.status, 200);
  assert.deepEqual(await edit.json(), { id, ...updated });

  const saved = JSON.parse(await readFile(dataFile, 'utf8'));
  assert.deepEqual(saved.find((api) => api.id === id), { id, ...updated });
  assert.deepEqual(await (await getApi(new Request(url), context)).json(), { id, ...updated });

  const deletion = await deleteApi(new Request(url, { method: 'DELETE' }), context);
  assert.equal(deletion.status, 204);
  assert.equal(await deletion.text(), '');

  const remaining = JSON.parse(await readFile(dataFile, 'utf8'));
  assert.equal(remaining.some((api) => api.id === id), false);
  assert.equal((await getApi(new Request(url), context)).status, 404);
  assert.equal((await deleteApi(new Request(url, { method: 'DELETE' }), context)).status, 404);
});

test('exports API details as Markdown and reflects catalog edits', async (t) => {
  await useTemporaryCatalog(t);
  const apiUrl = `${catalogUrl}/job-execution`;
  const markdownUrl = `${apiUrl}/markdown`;
  const context = routeContext('job-execution');
  const response = await getMarkdown(new Request(markdownUrl), context);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /^text\/markdown/);

  const markdown = await response.text();
  assert.ok(markdown.startsWith('# Job Execution\n'));
  assert.ok(markdown.includes('### GET /jobs/{jobId}/log\n\n**Summary** Get the log of a job'));

  const edit = await putApi(jsonRequest(apiUrl, 'PUT', {
    ...exampleApi,
    name: 'Inventory [North]',
    endpoints: [],
  }), context);
  assert.equal(edit.status, 200);
  const updated = await (await getMarkdown(new Request(markdownUrl), context)).text();
  assert.ok(updated.startsWith('# Inventory \\[North\\]\n'));
  assert.ok(updated.includes('No endpoints are listed.'));
  assert.ok(!updated.includes('/jobs'));
  assert.equal((await getMarkdown(new Request(`${catalogUrl}/missing-api/markdown`), routeContext('missing-api'))).status, 404);
});

test('rejects invalid requests without changing the catalog', async (t) => {
  const dataFile = await useTemporaryCatalog(t);
  const url = `${catalogUrl}/job-execution`;
  const context = routeContext('job-execution');
  const original = await (await getApi(new Request(url), context)).json();

  const missingName = await postApi(jsonRequest(catalogUrl, 'POST', { ...exampleApi, name: '  ' }));
  assert.equal(missingName.status, 400);
  assert.match((await missingName.json()).error, /name/i);

  const invalidEndpoint = await putApi(jsonRequest(url, 'PUT', {
    ...exampleApi,
    endpoints: [{ method: 'GET', path: 'relative-path', summary: 'List items' }],
  }), context);
  assert.equal(invalidEndpoint.status, 400);
  assert.match((await invalidEndpoint.json()).error, /Endpoint 1/);

  const repeatedEndpoint = await postApi(jsonRequest(catalogUrl, 'POST', {
    ...exampleApi,
    endpoints: [...exampleApi.endpoints, { method: 'get', path: ' /inventory ', summary: 'Duplicate' }],
  }));
  assert.equal(repeatedEndpoint.status, 400);
  assert.match((await repeatedEndpoint.json()).error, /repeats GET \/inventory/);

  const malformed = await postApi(new Request(catalogUrl, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{',
  }));
  assert.equal(malformed.status, 400);
  const missing = await putApi(jsonRequest(`${catalogUrl}/missing-api`, 'PUT', exampleApi), routeContext('missing-api'));
  assert.equal(missing.status, 404);
  assert.deepEqual(await (await getApi(new Request(url), context)).json(), original);
  await assert.rejects(readFile(dataFile), { code: 'ENOENT' });
});

test('keeps both successful creates when requests arrive together', async (t) => {
  const dataFile = await useTemporaryCatalog(t);
  const responses = await Promise.all([
    postApi(jsonRequest(catalogUrl, 'POST', { ...exampleApi, endpoints: [] })),
    postApi(jsonRequest(catalogUrl, 'POST', { ...exampleApi, name: 'Orders' })),
  ]);
  assert.deepEqual(responses.map((response) => response.status), [201, 201]);
  const created = await Promise.all(responses.map((response) => response.json()));
  const saved = JSON.parse(await readFile(dataFile, 'utf8'));
  assert.deepEqual(saved.find((api) => api.id === created[0].id), created[0]);
  assert.deepEqual(saved.find((api) => api.id === created[1].id), created[1]);
  assert.notEqual(created[0].id, created[1].id);
});
