import { useEffect, useState } from 'react';
import { apiMarkdownUrl, deleteApi, getApi, saveApi } from './api-client';
import { ApiForm } from './ApiForm';
import { VisibilityBadge } from './CatalogTable';
import { Drawer } from './Drawer';
import type { ApiDetails } from './types';

export function ApiDetailsPanel({ id, categories, onClose, onUpdated, onDeleted }: {
  id: string;
  categories: string[];
  onClose: () => void;
  onUpdated: (api: ApiDetails) => void;
  onDeleted: (id: string) => void;
}) {
  const [api, setApi] = useState<ApiDetails | null>(null);
  const [mode, setMode] = useState<'view' | 'edit' | 'delete'>('view');
  const [loadError, setLoadError] = useState('');
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    getApi(id, controller.signal)
      .then(setApi)
      .catch((error) => {
        if (!controller.signal.aborted) setLoadError(error.message);
      });
    return () => controller.abort();
  }, [id, loadAttempt]);

  async function confirmDelete() {
    setDeleteError('');
    setDeleting(true);
    try {
      await deleteApi(id);
      onDeleted(id);
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : 'Could not delete this API.');
    } finally {
      setDeleting(false);
    }
  }

  const title = mode === 'edit' ? 'Edit API' : mode === 'delete' ? 'Delete API' : api?.name ?? 'API details';

  return (
    <Drawer title={title} onClose={onClose}>
      {loadError && (
        <div className="panel-state">
          <p role="alert" className="error-message">{loadError}</p>
          <button className="button button-secondary" type="button" onClick={() => {
            setLoadError('');
            setLoadAttempt((attempt) => attempt + 1);
          }}>Try again</button>
        </div>
      )}
      {!api && !loadError && <p role="status" className="muted">Loading API details…</p>}

      {api && mode === 'view' && (
        <>
          <p className="detail-description">{api.description}</p>
          <dl className="detail-fields">
            <div><dt>Category</dt><dd><span className="category-tag">{api.category}</span></dd></div>
            <div><dt>Visibility</dt><dd><VisibilityBadge internal={api.internal} /></dd></div>
            <div><dt>API ID</dt><dd><code>{api.id}</code></dd></div>
          </dl>
          <div className="detail-actions">
            <button type="button" className="button button-secondary" onClick={() => setMode('edit')}>
              Edit API
            </button>
            <a className="button button-secondary" href={apiMarkdownUrl(api.id)} download={`${api.id}.md`}>
              Download Markdown
            </a>
            <button type="button" className="button button-danger-text" onClick={() => {
              setDeleteError('');
              setMode('delete');
            }}>
              Delete API
            </button>
          </div>

          <div className="section-header details-endpoints">
            <h3>Endpoints <span className="endpoint-count">{api.endpoints.length}</span></h3>
          </div>
          {api.endpoints.length === 0 ? (
            <p className="muted">This API has no endpoints yet.</p>
          ) : (
            <ul className="endpoint-list" aria-label="Endpoints">
              {api.endpoints.map(({ method, path, summary }) => (
                <li key={`${method} ${path}`}>
                  <span className={`method-badge method-${method.toLowerCase()}`}>{method}</span>
                  <div><code>{path}</code><p>{summary}</p></div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {api && mode === 'edit' && (
        <ApiForm api={api} categories={categories} onCancel={() => setMode('view')} onSave={async (input) => {
          const updatedApi = await saveApi(input, id);
          setApi(updatedApi);
          onUpdated(updatedApi);
          setMode('view');
        }} />
      )}

      {api && mode === 'delete' && (
        <div className="panel-state">
          <p>Remove <strong>{api.name}</strong> from the catalog?</p>
          {deleteError && <p role="alert" className="error-message">{deleteError}</p>}
          <div className="form-actions">
            <button type="button" className="button button-secondary" disabled={deleting} onClick={() => setMode('view')}>Cancel</button>
            <button type="button" className="button button-danger" disabled={deleting} onClick={confirmDelete}>
              {deleting ? 'Deleting…' : 'Delete API'}
            </button>
          </div>
        </div>
      )}
    </Drawer>
  );
}
