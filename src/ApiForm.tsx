import { useId, useRef, useState, type FormEvent } from 'react';
import { Plus, X } from 'lucide-react';
import { httpMethods } from '../shared/http-methods.js';
import type { ApiDetails, ApiInput, Endpoint, HttpMethod } from './types';

export function ApiForm({ api, categories, defaultCategory = '', onSave, onCancel }: {
  api?: ApiDetails;
  categories: string[];
  defaultCategory?: string;
  onSave: (input: ApiInput) => Promise<void>;
  onCancel: () => void;
}) {
  const [endpoints, setEndpoints] = useState(() =>
    (api?.endpoints ?? []).map((endpoint, key) => ({ ...endpoint, key })),
  );
  const nextEndpointKey = useRef(endpoints.length);
  const categorySuggestionsId = useId();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function addEndpoint() {
    const key = nextEndpointKey.current++;
    setEndpoints((previous) => [...previous, { key, method: 'GET', path: '', summary: '' }]);
  }

  function updateEndpoint(key: number, changes: Partial<Endpoint>) {
    setEndpoints((previous) => previous.map((endpoint) => (
      endpoint.key === key ? { ...endpoint, ...changes } : endpoint
    )));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const input: ApiInput = {
      name: String(fields.get('name')),
      category: String(fields.get('category')),
      description: String(fields.get('description')),
      internal: fields.get('visibility') === 'internal',
      endpoints: endpoints.map(({ method, path, summary }) => ({ method, path, summary })),
    };

    setError('');
    setSaving(true);
    try {
      await onSave(input);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not save this API.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="api-form" onSubmit={handleSubmit}>
      <fieldset disabled={saving} className="form-fields">
        <label>
          API name
          <input name="name" defaultValue={api?.name} placeholder="e.g. Inventory" required />
        </label>
        <div className="form-columns">
          <label>
            Category
            <input
              name="category"
              list={categorySuggestionsId}
              defaultValue={api?.category ?? defaultCategory}
              placeholder="e.g. Data"
              required
            />
            <datalist id={categorySuggestionsId}>
              {categories.map((category) => <option key={category} value={category} />)}
            </datalist>
          </label>
          <label>
            Visibility
            <select name="visibility" defaultValue={api?.internal ? 'internal' : 'public'}>
              <option value="public">Public</option>
              <option value="internal">Internal</option>
            </select>
          </label>
        </div>
        <label>
          Description
          <textarea name="description" defaultValue={api?.description} rows={3} required />
        </label>

        <div className="section-header">
          <h3>Endpoints</h3>
          <button type="button" className="button button-secondary" onClick={addEndpoint}>
            <Plus size={16} aria-hidden="true" /> Add endpoint
          </button>
        </div>
        {endpoints.length === 0 && <p className="muted">You can add endpoints later.</p>}
        {endpoints.map((endpoint, index) => (
          <fieldset className="endpoint-fields" key={endpoint.key}>
            <legend>Endpoint {index + 1}</legend>
            <div className="endpoint-inputs">
              <label>
                Method
                <select value={endpoint.method} onChange={(event) => updateEndpoint(endpoint.key, {
                  method: event.target.value as HttpMethod,
                })}>
                  {httpMethods.map((method) => <option key={method}>{method}</option>)}
                </select>
              </label>
              <label>
                Path
                <input
                  value={endpoint.path}
                  onChange={(event) => updateEndpoint(endpoint.key, { path: event.target.value })}
                  placeholder="/items/{id}"
                  required
                />
              </label>
              <button
                className="icon-button remove-endpoint"
                type="button"
                aria-label={`Remove endpoint ${index + 1}`}
                onClick={() => setEndpoints((previous) => previous.filter((row) => row.key !== endpoint.key))}
              >
                <X size={17} aria-hidden="true" />
              </button>
            </div>
            <label>
              Summary
              <input
                value={endpoint.summary}
                onChange={(event) => updateEndpoint(endpoint.key, { summary: event.target.value })}
                placeholder="e.g. Get an item"
                required
              />
            </label>
          </fieldset>
        ))}
      </fieldset>

      {error && <p role="alert" className="error-message">{error}</p>}
      <div className="form-actions">
        <button type="button" className="button button-secondary" onClick={onCancel} disabled={saving}>Cancel</button>
        <button className="button button-primary" disabled={saving}>
          {saving ? 'Saving…' : api ? 'Save changes' : 'Add API'}
        </button>
      </div>
    </form>
  );
}
