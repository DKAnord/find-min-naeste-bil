import { useEffect } from 'react';
import { getAppTitle } from './config/appConfig';
import { ALL_CARS } from './data/cars';
import { CRITERIA_CATALOG } from './data/criteria';

export function App() {
  const appTitle = getAppTitle();

  useEffect(() => {
    document.title = appTitle;
  }, [appTitle]);

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="border-b border-border-subtle bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <img src="/favicon.svg" alt="" className="h-8 w-8 rounded-lg" />
            <h1 className="text-lg font-semibold tracking-tight text-ink">
              {appTitle}
            </h1>
          </div>
          <p className="text-sm text-ink-muted tabular-nums">
            {ALL_CARS.length} biler · {CRITERIA_CATALOG.length} kriterier
          </p>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <p className="max-w-prose text-sm text-ink-secondary">
          Projektet er klargjort. Kriterie-panel, match-motor, resultatvisning,
          visuelle showroom-komponenter og kompromis-kort kobles på her.
        </p>
      </main>
    </div>
  );
}
