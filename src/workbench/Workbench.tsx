import { type PointerEvent, useEffect, useReducer, useRef } from 'react';
import { SHELF_ADDRESS, benchAddress } from '../addresses';
import type { Relic } from '../relics';
import type { Metal } from '../rules/pour';
import type { Move, Tip, Turn } from '../rules/moving';
import { prefersReducedMotion } from '../motion';
import { SoundButton } from '../sound/SoundButton';
import { playSound, stopSound } from '../sound/sounds';
import { letterShortcuts } from '../letterShortcuts';
import { RulesButton } from '../rulesScreen/RulesButton';
import { isRulesOpen } from '../rulesScreen/RulesDialog';
import { useSwitch } from '../useSwitch';
import { FinishedButtons } from './FinishedButtons';
import MoldScene from './MoldScene';
import { shortcutFor } from './shortcuts';
import { type Action, type Workbench as Bench, isSmokeShowing, openFinished, openWorkbench, rowsDeep, workbenchReducer } from './benchState';
import { fillingSeconds, pourSeconds } from './fillTiming';
import { soundCue } from './soundCue';
import { statusText } from './statusText';
import './workbench.css';

const METAL_FACT: Record<Metal, string> = {
  bronze: 'Bronze flows anywhere',
  iron: 'Iron sets after 9 blocks',
};
interface MoveButton<M> {
  move: M;
  label: string;
  key: string;
  icon: string;
}
const TIPS: MoveButton<Tip>[] = [
  { move: 'left', label: 'Tip left', key: 'A', icon: 'M15 5l-7 7 7 7' },
  { move: 'away', label: 'Tip away', key: 'W', icon: 'M5 15l7-7 7 7' },
  { move: 'toward', label: 'Tip toward you', key: 'S', icon: 'M5 9l7 7 7-7' },
  { move: 'right', label: 'Tip right', key: 'D', icon: 'M9 5l7 7-7 7' },
];
const TURNS: MoveButton<Turn>[] = [
  { move: 'turnRight', label: 'Turn clockwise, keeping holes', key: 'Q', icon: 'M4 12a8 8 0 1 0 3-6.2M4 4v4.5h4.5' },
  { move: 'turnLeft', label: 'Turn counterclockwise, keeping holes', key: 'E', icon: 'M20 12a8 8 0 1 1-3-6.2M20 4v4.5h-4.5' },
];
const moldLabel = (hasLetters: boolean) =>
  'Stone mold. Arrow keys choose a spot, Space drills, ' +
  (hasLetters
    ? 'A W S D tip, Q and E turn, bracket keys move the cut, B blows smoke, P pours, H opens the rules, '
    : 'the buttons do the rest, ') +
  'Escape returns to the shelf.';
/** Names a button's key only while the key works. */
const withKey = (label: string, key: string, hasLetters: boolean) => (hasLetters ? `${label} (${key})` : label);
const SWIPE_PIXELS = 70;

/** Add ?fps to the address to see the frame rate. */
const SHOW_FRAME_RATE = new URLSearchParams(location.search).has('fps');

interface Props {
  relic: Relic;
  /** Where to go once the relic is cast. */
  onward: { address: string; label: string; isLast: boolean };
  /** Set when looking back at a relic that's already cast. Holds how many pours it took, if known. */
  finished?: { pours: number | null };
  /** Called when a pour works. */
  onCast: (relicId: string, pours: number) => void;
}

export default function Workbench({ relic, onward, finished, onCast }: Props) {
  const [bench, dispatch] = useReducer(workbenchReducer, relic, () =>
    finished ? openFinished(relic, finished.pours) : openWorkbench(relic),
  );
  const hasLetters = useSwitch(letterShortcuts);
  const stage = useRef<HTMLDivElement>(null);
  const frameRate = useRef<HTMLParagraphElement>(null);
  const move = (step: Move) => dispatch({ type: 'move', move: step });
  const swipe = useSwipe(move);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isRulesOpen()) return;
      if (event.key === 'Escape') {
        location.hash = SHELF_ADDRESS;
        return;
      }
      const action = shortcutFor(event, letterShortcuts.isOn());
      if (!action) return;
      event.preventDefault();
      dispatch(action);
      // After a click on a button, Space would press it again and not drill the chosen spot.
      if (action.type === 'moveCursor') stage.current?.focus({ preventScroll: true });
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const isLookingBack = finished !== undefined;
  useEffect(() => {
    // A finished relic puts focus on its main button instead.
    if (!isLookingBack) stage.current?.focus({ preventScroll: true });
  }, [isLookingBack]);

  const { phase, mold, result } = bench;
  useEffect(() => {
    if (phase !== 'pouring' || !result) return;
    const wait = pourSeconds(mold, result, prefersReducedMotion()) * 1000;
    const timer = setTimeout(() => dispatch({ type: 'finishPour' }), wait);
    return () => clearTimeout(timer);
  }, [phase, mold, result]);

  const lastHeard = useRef(bench);
  useEffect(() => {
    const cue = soundCue(lastHeard.current, bench);
    lastHeard.current = bench;
    if (!cue) return;
    const isPour = cue === 'pour' && bench.result && !prefersReducedMotion();
    playSound(cue, isPour ? fillingSeconds(bench.mold, bench.result!) : 0.15);
  }, [bench]);
  useEffect(() => stopSound, []);

  const isCast = phase === 'cast';
  const { pours } = bench;
  useEffect(() => {
    if (isCast && result && pours) onCast(relic.id, pours);
  }, [isCast, result, pours, onCast, relic.id]);

  const isLocked = phase === 'pouring';
  const canPour = bench.phase === 'planning' && bench.holes.pour !== null;
  const pressAndFocusMold = (action: Action) => {
    dispatch(action);
    // The button turns off or disappears, which would drop keyboard focus.
    stage.current?.focus({ preventScroll: true });
  };
  const castAgain = () => {
    if (finished) location.hash = benchAddress(relic.id);
    else pressAndFocusMold({ type: 'startAgain' });
  };

  return (
    <main className="workbench">
      <div
        className="stage"
        ref={stage}
        tabIndex={isCast ? -1 : 0}
        role={isCast ? 'img' : 'application'}
        aria-label={isCast ? `${relic.name}, cast in ${relic.metal}` : moldLabel(hasLetters)}
        {...swipe}
      >
        <MoldScene
          bench={bench}
          onTap={(block) => dispatch({ type: 'tap', block })}
          onFrameRate={
            SHOW_FRAME_RATE
              ? (text) => {
                  if (frameRate.current) frameRate.current.textContent = text;
                }
              : undefined
          }
        />
      </div>

      <header className="relic-card">
        <h1>{relic.name}</h1>
        <blockquote>{relic.commission}</blockquote>
        <cite>{relic.customer}</cite>
        {!isCast && (
          <p className="facts">
            <span>{METAL_FACT[relic.metal]}</span>
            <span>{relic.vents ? `Vents ${bench.holes.vents.length} of ${relic.vents}` : 'No vents'}</span>
          </p>
        )}
        {relic.lesson && phase === 'planning' && !bench.holes.pour && (
          <p className="lesson">
            <b>New.</b> {relic.lesson}
          </p>
        )}
      </header>
      <nav className="corner">
        <a className="text-link" href={SHELF_ADDRESS}>
          Forge shelf
        </a>
        <RulesButton />
        <SoundButton />
      </nav>
      {SHOW_FRAME_RATE && <p className="frame-rate" ref={frameRate} />}

      <footer className="controls">
        <p className="status" role="status" data-strong={bench.phase !== 'planning' || bench.note !== ''}>
          {statusText(bench)}
          {isCast && onward.isLast && ' That was the last one. The shelf is full.'}
        </p>
        {isCast ? (
          <FinishedButtons relic={relic} onward={onward} onCastAgain={castAgain} />
        ) : (
          <div className="tools">
            <MoveButtons title="Tip" label="Tip the mold" moves={TIPS} hasLetters={hasLetters} disabled={isLocked} onMove={move} />
            <MoveButtons title="Turn" label="Turn the mold" moves={TURNS} hasLetters={hasLetters} disabled={isLocked} onMove={move} />
            <CutSlider bench={bench} disabled={isLocked} onCut={(row) => dispatch({ type: 'cut', row })} />
            <button
              className="second-button"
              title={withKey('Smoke', 'B', hasLetters)}
              disabled={isLocked}
              onClick={() => dispatch({ type: 'toggleSmoke' })}
            >
              {isSmokeShowing(bench) ? 'Clear smoke' : 'Blow smoke'}
            </button>
            <button className="main-button" disabled={!canPour} onClick={() => pressAndFocusMold({ type: 'pour' })}>
              Pour
            </button>
          </div>
        )}
      </footer>
    </main>
  );
}

function MoveButtons<M extends Move>(props: {
  title: string;
  label: string;
  moves: MoveButton<M>[];
  hasLetters: boolean;
  disabled: boolean;
  onMove: (move: M) => void;
}) {
  return (
    <div className="tool" role="group" aria-label={props.label}>
      <span className="tool-title" aria-hidden="true">
        {props.title}
      </span>
      {props.moves.map(({ move, label, key, icon }) => (
        <button
          key={move}
          className="icon-button"
          aria-label={withKey(label, key, props.hasLetters)}
          title={withKey(label, key, props.hasLetters)}
          disabled={props.disabled}
          onClick={() => props.onMove(move)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={icon} />
          </svg>
        </button>
      ))}
    </div>
  );
}

/** Slides from whole stone on the left to the back row on the right. */
function CutSlider({ bench, disabled, onCut }: { bench: Bench; disabled: boolean; onCut: (row: number) => void }) {
  const rows = rowsDeep(bench.mold);
  const removed = rows - bench.cut;
  return (
    <label className="tool cut">
      <span>Cut</span>
      <input
        type="range"
        min={0}
        max={rows}
        value={removed}
        disabled={disabled}
        aria-label="How deep the stone is cut open"
        aria-valuetext={removed === 0 ? 'Whole stone' : `Row ${removed} of ${rows}`}
        onChange={(event) => onCut(rows - event.target.valueAsNumber)}
      />
    </label>
  );
}

function useSwipe(onSwipe: (tip: Tip) => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  return {
    onPointerDown: (event: PointerEvent) => {
      // A second finger means a pinch, not a swipe.
      start.current = event.isPrimary ? { x: event.clientX, y: event.clientY } : null;
    },
    onPointerCancel: () => {
      start.current = null;
    },
    onPointerUp: (event: PointerEvent) => {
      if (!start.current) return;
      const x = event.clientX - start.current.x;
      const y = event.clientY - start.current.y;
      start.current = null;
      if (Math.hypot(x, y) < SWIPE_PIXELS) return;
      if (Math.abs(x) > Math.abs(y)) onSwipe(x < 0 ? 'left' : 'right');
      else onSwipe(y < 0 ? 'away' : 'toward');
    },
  };
}
