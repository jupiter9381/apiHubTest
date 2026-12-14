import { connection } from 'next/server';
import { listApis } from '../server/catalog';
import App from '../src/App';

export default async function CatalogPage() {
  await connection();
  return <App initialApis={listApis()} />;
}
