import { Suspense, lazy, useEffect, useState, useSyncExternalStore } from 'react';
import { SHELF_ADDRESS, benchAddress } from './addresses';
import { canDraw3D } from './canDraw3D';
import { type ProgressStore, createProgressStore } from './progress';
import { RELICS, type Relic, nextUnmade } from './relics';
import { Shelf } from './shelf/Shelf';

// Three.js is large, so it loads separately, behind a message.
const Workbench = lazy(() => import('./workbench/Workbench'));

const browserProgress = createProgressStore(() => localStorage);

export function App({ store = browserProgress }: { store?: ProgressStore }) {
  const address = useSyncExternalStore(watchAddress, () => location.hash);
  const progress = useSyncExternalStore(store.subscribe, store.current);
  // The link that was pressed is gone after moving on, so keyboard focus needs a new home.
  const [hasMovedOn, setHasMovedOn] = useState(false);
  useEffect(() => watchAddress(() => setHasMovedOn(true)), []);

  const relic = RELICS.find(({ id }) => address === benchAddress(id));
  if (!relic) return <Shelf progress={progress} focusTitle={hasMovedOn} />;
  if (!canDraw3D()) return <NoForge />;
  return (
    <Suspense fallback={<p className="loading">Heating the forge</p>}>
      <Workbench
        key={relic.id}
        relic={relic}
        onward={onwardFrom(relic, progress.finished)}
        onCast={store.finish}
        focusMold={hasMovedOn}
      />
    </Suspense>
  );
}

/** Where the main button leads once this relic is cast. */
function onwardFrom(relic: Relic, finished: ReadonlySet<string>) {
  const next = nextUnmade(new Set([...finished, relic.id]));
  return next
    ? { address: benchAddress(next.id), label: `Next: ${next.name}`, isLast: false }
    : { address: SHELF_ADDRESS, label: 'See the shelf', isLast: true };
}

function watchAddress(onChange: () => void) {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

function NoForge() {
  return (
    <main className="no-forge">
      <h1>The forge won’t light</h1>
      <p>
        Vent &amp; Pour needs 3D graphics, and this browser can’t show them. Turn on hardware acceleration in your
        browser’s settings, or try another browser or device.
      </p>
      <a className="text-link" href={SHELF_ADDRESS}>
        Forge shelf
      </a>
    </main>
  );
}
