'use client';

export default function CatalogError() {
  return (
    <main className="page-content">
      <header className="page-heading"><h1>API catalog</h1></header>
      <div className="catalog list-message">
        <p role="alert">Could not load the catalog.</p>
        <button type="button" className="button button-secondary" onClick={() => window.location.reload()}>
          Try again
        </button>
      </div>
    </main>
  );
}
