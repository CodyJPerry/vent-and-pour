import { type CSSProperties, useEffect, useRef } from 'react';
import { benchAddress, relicAddress } from '../addresses';
import type { Progress } from '../progress';
import { RELICS, type Relic, TIERS, nextUnmade } from '../relics';
import { RulesButton } from '../rulesScreen/RulesButton';
import { pictureOf } from './pictures';
import './shelf.css';

interface Props {
  progress: Progress;
  /** Puts keyboard focus on the title when coming back from the workbench. */
  focusTitle: boolean;
}

/** Home screen, level menu and trophies in one. Casting a relic turns its wood to metal. */
export function Shelf({ progress: { finished, canSave }, focusTitle }: Props) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (focusTitle) title.current?.focus();
  }, [focusTitle]);
  const next = nextUnmade(finished);

  return (
    <main className="shelf">
      <header>
        <h1 ref={title} tabIndex={-1}>
          Vent &amp; Pour
        </h1>
        <p className="lead">{leadText(finished.size)}</p>
        {next && (
          <a className="main-button" href={benchAddress(next.id)}>
            {finished.size ? `Next: ${next.name}` : `Start with ${next.name}`}
          </a>
        )}
        <div>
          <RulesButton />
        </div>
        {!canSave && (
          <p className="save-warning">
            This browser can’t save progress. Finished relics turn back to wood when you close it.
          </p>
        )}
      </header>
      <div className="planks">
        {TIERS.map((tier) => (
          <section key={tier} aria-labelledby={`tier-${tier}`}>
            <h2 id={`tier-${tier}`}>{tier}</h2>
            <ul>
              {RELICS.filter((relic) => relic.tier === tier).map((relic) => (
                <li key={relic.id}>
                  <RelicLink relic={relic} isFinished={finished.has(relic.id)} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}

function RelicLink({ relic, isFinished }: { relic: Relic; isFinished: boolean }) {
  const { file, width, height } = pictureOf(relic.id, isFinished ? 'metal' : 'wood');
  const size = { '--blocks-wide': width, '--blocks-high': height } as CSSProperties;
  return (
    <a href={isFinished ? relicAddress(relic.id) : benchAddress(relic.id)}>
      <span className="stand">
        <img src={file} alt="" style={size} />
      </span>
      <span className="label">
        <b>{relic.name}</b>{' '}
        <small>
          {isFinished ? (
            <>
              Cast in {relic.metal} <span aria-hidden="true">✓</span>
            </>
          ) : (
            METAL_NAME[relic.metal]
          )}
        </small>
      </span>
    </a>
  );
}

const METAL_NAME = { bronze: 'Bronze', iron: 'Iron' };

function leadText(cast: number): string {
  if (cast === 0) {
    return 'Eight commissions are waiting. Each one starts as a carved pattern and a stone mold. Find where the metal goes in and the air gets out.';
  }
  if (cast === RELICS.length) return 'All eight relics are cast. Pick any of them to look closer or print it.';
  return `${cast} of ${RELICS.length} relics cast. The rest are still wood.`;
}
