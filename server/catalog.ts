import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { toApiSummary, type ApiDetails, type ApiInput } from '../src/types.ts';

const seedFile = join(process.cwd(), 'data', 'apis.json');

function catalogFile() {
  const configuredFile = process.env.APIHUB_DATA_FILE?.trim();
  return configuredFile || join(process.cwd(), 'data', 'catalog.json');
}

function readCatalog(): ApiDetails[] {
  const file = catalogFile();
  // The saved file is runtime data. Only the starting file belongs in the build.
  if (existsSync(/* turbopackIgnore: true */ file)) {
    return JSON.parse(readFileSync(/* turbopackIgnore: true */ file, 'utf8'));
  }
  return JSON.parse(readFileSync(seedFile, 'utf8'));
}

function saveCatalog(apis: ApiDetails[]) {
  const file = catalogFile();
  const temporaryFile = `${file}.tmp`;
  writeFileSync(temporaryFile, `${JSON.stringify(apis, null, 2)}\n`, 'utf8');
  renameSync(temporaryFile, file);
}

export function listApis() {
  return readCatalog().map(toApiSummary);
}

export function findApi(id: string) {
  return readCatalog().find((api) => api.id === id);
}

// Keep each read and write together so requests on one Node process save in order.
export function addApi(input: ApiInput) {
  const apis = readCatalog();
  const api = { id: randomUUID(), ...input };
  saveCatalog([...apis, api]);
  return api;
}

export function updateApi(id: string, input: ApiInput) {
  const apis = readCatalog();
  const index = apis.findIndex((api) => api.id === id);
  if (index < 0) return undefined;

  const api = { id, ...input };
  apis[index] = api;
  saveCatalog(apis);
  return api;
}

export function removeApi(id: string) {
  const apis = readCatalog();
  const remainingApis = apis.filter((api) => api.id !== id);
  if (remainingApis.length === apis.length) return false;

  saveCatalog(remainingApis);
  return true;
}
