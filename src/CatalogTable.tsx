import type { ApiSummary } from './types';

export function VisibilityBadge({ internal }: { internal: boolean }) {
  return (
    <span className={`visibility ${internal ? 'visibility-internal' : 'visibility-public'}`}>
      <span aria-hidden="true" />
      {internal ? 'Internal' : 'Public'}
    </span>
  );
}

export function CatalogTable({ apis, onOpen }: {
  apis: ApiSummary[];
  onOpen: (id: string) => void;
}) {
  return (
    <table className="catalog-table" aria-label="APIs">
      <thead>
        <tr>
          <th scope="col">API</th>
          <th scope="col" className="category-column">Category</th>
          <th scope="col" className="visibility-column">Visibility</th>
          <th scope="col" className="count-column">Endpoints</th>
        </tr>
      </thead>
      <tbody>
        {apis.map((api) => (
          <tr key={api.id}>
            <td>
              <button type="button" className="api-name" aria-haspopup="dialog" onClick={() => onOpen(api.id)}>
                {api.name}
              </button>
              <p className="api-description">{api.description}</p>
              <p className="mobile-meta">{api.category} · {api.internal ? 'Internal' : 'Public'}</p>
            </td>
            <td className="category-column"><span className="category-tag">{api.category}</span></td>
            <td className="visibility-column"><VisibilityBadge internal={api.internal} /></td>
            <td className="count-column">{api.endpointCount}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
