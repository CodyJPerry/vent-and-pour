import { lazy, Suspense } from 'react';
import { canDraw3D } from './canDraw3D';

// Three.js is large, so it loads separately and never delays the title.
const StoneBlock = lazy(() => import('./StoneBlock'));

export function App() {
  return (
    <main className="title-page">
      <h1>Vent &amp; Pour</h1>
      <p>The forge is being built.</p>
      <div className="stone-block" aria-hidden="true">
        {canDraw3D() && (
          <Suspense fallback={null}>
            <StoneBlock />
          </Suspense>
        )}
      </div>
    </main>
  );
}
