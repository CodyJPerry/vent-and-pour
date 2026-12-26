import { Suspense, lazy, useEffect, useState, useSyncExternalStore } from 'react';
import { canDraw3D } from './canDraw3D';
import { RELICS, nextRelic } from './relics';

// Three.js is large, so it loads separately, behind a message.
const Workbench = lazy(() => import('./workbench/Workbench'));

const WORKBENCH_ADDRESS = '#/bench/';

export function App() {
  const address = useSyncExternalStore(watchAddress, () => location.hash);
  // The Horseshoe opens first until the forge shelf is built.
  const relic = RELICS.find(({ id }) => address === WORKBENCH_ADDRESS + id) ?? RELICS[0];
  const [hasMovedOn, setHasMovedOn] = useState(false);
  useEffect(() => watchAddress(() => setHasMovedOn(true)), []);
  const next = nextRelic(relic);
  const onward = next ?? RELICS[0];

  if (!canDraw3D()) return <NoForge />;
  return (
    <Suspense fallback={<p className="loading">Heating the forge</p>}>
      <Workbench
        key={relic.id}
        relic={relic}
        onward={{
          address: WORKBENCH_ADDRESS + onward.id,
          label: next ? `Next: ${next.name}` : `Back to ${onward.name}`,
          isLast: !next,
        }}
        // The link that was pressed is gone, so keyboard focus needs a new home.
        focusMold={hasMovedOn}
      />
    </Suspense>
  );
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
    </main>
  );
}
