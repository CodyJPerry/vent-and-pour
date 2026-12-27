import { useEffect, useRef } from 'react';
import { letterShortcuts } from '../letterShortcuts';
import { useSwitch } from '../useSwitch';
import './rules.css';

const KEYS: { keys: string; does: string; isLetter?: boolean }[] = [
  { keys: 'Arrow keys', does: 'Choose a spot' },
  { keys: 'Space', does: 'Drill or fill a hole' },
  { keys: 'Esc', does: 'Forge shelf' },
  { keys: 'A W S D', does: 'Tip the mold', isLetter: true },
  { keys: 'Q E', does: 'Turn it, keeping holes', isLetter: true },
  { keys: '[ ]', does: 'Move the cut', isLetter: true },
  { keys: 'B', does: 'Blow smoke', isLetter: true },
  { keys: 'P', does: 'Pour', isLetter: true },
  { keys: 'H', does: 'Rules', isLetter: true },
];

/** True while the rules cover the game, which must then ignore the keyboard. */
export const isRulesOpen = () => document.querySelector('dialog[open]') !== null;

export function RulesDialog({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const hasLetters = useSwitch(letterShortcuts);
  // Closing it this way, and not just removing it, sends keyboard focus back to where it was.
  const close = () => dialog.current?.close();

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
    // The browser would choose the first control, which can be scrolled out of sight below the rules.
    title.current?.focus();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="rules"
      aria-labelledby="rules-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialog.current) close();
      }}
    >
      {/* Fills the dialog, so only a click outside it lands on the dialog itself. */}
      <div className="rules-page">
        <h2 id="rules-title" ref={title} tabIndex={-1}>
          Rules of the forge
        </h2>
        <ol>
          <li>
            <b>Air rises.</b> It gets stuck at dead ends, the high spots with no way up. Every dead end needs a hole.
          </li>
          <li>
            <b>You pour through one hole.</b> Vents are extra holes that only let air out.
          </li>
          <li>
            <b>Holes go straight down.</b> They reach the first hollow block below. Tip the mold to bring a new side up.
          </li>
          <li>
            <b>Iron sets after 9 blocks,</b> counted from the pour hole. Bronze flows anywhere.
          </li>
          <li>
            <b>Engraved sides can’t be drilled.</b>
          </li>
        </ol>
        <p>Smoke marks every dead end. Use it as often as you like.</p>
        <h3>Keyboard</h3>
        <dl>
          {KEYS.filter(({ isLetter }) => hasLetters || !isLetter).map(({ keys, does }) => (
            <div key={keys}>
              <dt>{keys}</dt>
              <dd>{does}</dd>
            </div>
          ))}
        </dl>
        <label className="letters-switch">
          <input
            type="checkbox"
            role="switch"
            checked={hasLetters}
            aria-describedby="letters-note"
            onChange={(event) => letterShortcuts.set(event.target.checked)}
          />
          Letter shortcuts
        </label>
        <p id="letters-note">Turn these off if stray letters move the mold, as voice control can. Everything has a button too.</p>
        <button className="main-button" onClick={close}>
          Back to work
        </button>
      </div>
    </dialog>
  );
}
