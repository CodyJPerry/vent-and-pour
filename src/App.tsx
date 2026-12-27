import { Suspense, lazy, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { SHELF_ADDRESS, benchAddress, relicAddress } from './addresses';
import { canDraw3D } from './canDraw3D';
import { type Finished, type ProgressStore, createProgressStore } from './progress';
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

  const { finished } = progress;
  const isLookingBack = RELICS.some(({ id }) => address === relicAddress(id) && finished.has(id));
  const relic = RELICS.find(({ id }) => address === (isLookingBack ? relicAddress(id) : benchAddress(id)));
  if (!relic) return <Shelf progress={progress} focusTitle={hasMovedOn} />;
  if (!canDraw3D()) return <NoForge focusTitle={hasMovedOn} />;
  return (
    <Suspense fallback={<p className="loading">Heating the forge</p>}>
      <Workbench
        key={address}
        relic={relic}
        onward={onwardFrom(relic, finished)}
        finished={isLookingBack ? { pours: finished.get(relic.id) ?? null } : undefined}
        onCast={store.finish}
      />
    </Suspense>
  );
}

/** Where the main button leads once this relic is cast. */
function onwardFrom(relic: Relic, finished: Finished) {
  const next = nextUnmade(new Set([...finished.keys(), relic.id]));
  return next
    ? { address: benchAddress(next.id), label: `Next: ${next.name}`, isLast: false }
    : { address: SHELF_ADDRESS, label: 'See the full shelf', isLast: true };
}

function watchAddress(onChange: () => void) {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

function NoForge({ focusTitle }: { focusTitle: boolean }) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (focusTitle) title.current?.focus();
  }, [focusTitle]);
  return (
    <main className="no-forge">
      <h1 ref={title} tabIndex={-1}>
        The forge won’t light
      </h1>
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
