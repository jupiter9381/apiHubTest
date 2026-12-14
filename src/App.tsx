'use client';

import { useState } from 'react';
import { CodeXml, Plus, Search, X } from 'lucide-react';
import { saveApi } from './api-client';
import { ApiDetailsPanel } from './ApiDetailsPanel';
import { ApiForm } from './ApiForm';
import { CatalogTable } from './CatalogTable';
import { Drawer } from './Drawer';
import { toApiSummary, type ApiSummary } from './types';

type Panel = { type: 'add' } | { type: 'details'; id: string };

const nameCollator = new Intl.Collator('en', { sensitivity: 'base' });

export default function App({ initialApis }: { initialApis: ApiSummary[] }) {
  const [apis, setApis] = useState(initialApis);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('asc');
  const [panel, setPanel] = useState<Panel | null>(null);

  const categories = [...new Set(apis.map((api) => api.category))].sort(nameCollator.compare);
  const activeCategory = categories.includes(category) ? category : '';
  const query = search.trim().toLowerCase();
  const visibleApis = apis
    .filter((api) => !activeCategory || api.category === activeCategory)
    .filter((api) => [api.name, api.category, api.description].some((text) => text.toLowerCase().includes(query)))
    .sort((first, second) => {
      if (sort === 'desc') return nameCollator.compare(second.name, first.name);
      return nameCollator.compare(first.name, second.name);
    });

  function closePanel() {
    setPanel((current) => current === panel ? null : current);
  }

  return (
    <>
      <header className="site-header">
        <div className="brand">
          <span className="brand-icon"><CodeXml size={20} aria-hidden="true" /></span>
          <strong>APIHub</strong>
        </div>
      </header>

      <main className="page-content">
        <header className="page-heading">
          <h1>API catalog</h1>
          <button type="button" className="button button-primary add-api" aria-haspopup="dialog" onClick={() => setPanel({ type: 'add' })}>
            <Plus size={17} aria-hidden="true" /> Add API
          </button>
        </header>

        <section className="catalog" aria-label="API results">
          <div className="toolbar">
            <div className="search-field">
              <Search size={17} aria-hidden="true" />
              <input type="search" aria-label="Search APIs" placeholder="Search APIs…" value={search} onChange={(event) => setSearch(event.target.value)} />
              {search && <button type="button" aria-label="Clear search" className="icon-button" onClick={() => setSearch('')}><X size={16} aria-hidden="true" /></button>}
            </div>
            <select aria-label="Filter by category" value={activeCategory} onChange={(event) => setCategory(event.target.value)}>
              <option value="">All categories</option>
              {categories.map((name) => <option key={name}>{name}</option>)}
            </select>
            <select aria-label="Sort APIs" value={sort} onChange={(event) => setSort(event.target.value)}>
              <option value="asc">Name A–Z</option>
              <option value="desc">Name Z–A</option>
            </select>
          </div>

          {visibleApis.length > 0 ? (
            <CatalogTable apis={visibleApis} onOpen={(id) => setPanel({ type: 'details', id })} />
          ) : (
            <div className="list-message"><p>{apis.length ? 'No APIs match your filters.' : 'The catalog is empty.'}</p></div>
          )}
          <p role="status" className="table-footer">Showing {visibleApis.length} of {apis.length} {apis.length === 1 ? 'API' : 'APIs'}</p>
        </section>
      </main>

      {panel?.type === 'add' && (
        <Drawer title="Add API" onClose={closePanel}>
          <ApiForm categories={categories} defaultCategory={activeCategory} onCancel={closePanel} onSave={async (input) => {
            const newApi = await saveApi(input);
            setApis((previous) => [...previous, toApiSummary(newApi)]);
            setPanel((current) => current === panel ? { type: 'details', id: newApi.id } : current);
          }} />
        </Drawer>
      )}
      {panel?.type === 'details' && (
        <ApiDetailsPanel key={panel.id} id={panel.id} categories={categories} onClose={closePanel}
          onUpdated={(api) => setApis((previous) => previous.map((entry) => entry.id === api.id ? toApiSummary(api) : entry))}
          onDeleted={(id) => {
            setApis((previous) => previous.filter((api) => api.id !== id));
            closePanel();
          }}
        />
      )}
    </>
  );
}
