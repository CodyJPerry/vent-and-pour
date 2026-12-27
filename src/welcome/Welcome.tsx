import { SHELF_ADDRESS, benchAddress } from '../addresses';
import type { Progress } from '../progress';
import { nextUnmade } from '../relics';
import { SaveWarning } from '../SaveWarning';
import { pictureOf } from '../shelf/pictures';
import { SoundButton } from '../sound/SoundButton';
import { useFocusedTitle } from '../useFocusedTitle';
import { Firelight } from './Firelight';
import drilledMold from './drilled.webp';
import mold from './mold.webp';
import './welcome.css';

/** The mold stands the way up that can't be cast, so the pictures don't give an answer away. */
const STEPS = [
  {
    title: 'Read the mold.',
    text: 'Each relic is a hollow inside a block of stone. Tip it to choose which side faces up.',
    picture: mold,
  },
  {
    title: 'Drill your holes.',
    text: 'One lets the metal in. The others let the air out.',
    picture: drilledMold,
  },
  {
    title: 'Pour.',
    text: 'Trapped air leaves gaps, so give it a way up. If a pour fails, you’ll see why, and you can try again as often as you like.',
    picture: pictureOf('crown', 'metal').file,
  },
];

interface Props {
  progress: Progress;
  hasMovedOn: boolean;
  /** Called on the way out, because the shelf can share this screen's address. */
  onLeave: () => void;
}

/** Greets a new player and explains the job. */
export function Welcome({ progress: { finished, canSave }, hasMovedOn, onLeave }: Props) {
  const title = useFocusedTitle(hasMovedOn);
  const next = nextUnmade(finished);
  return (
    <main className="welcome">
      <Firelight />
      <header>
        <p className="game-name">Vent &amp; Pour</p>
        <h1 ref={title} tabIndex={-1}>
          Welcome to the forge
        </h1>
        <p className="lead">
          Come in, and mind the sparks. You’re the new moldmaker, and eight customers are waiting.
        </p>
        <div className="welcome-sound">
          <SoundButton />
        </div>
      </header>
      <ol className="steps">
        {STEPS.map((step) => (
          <li key={step.title}>
            <span className="step-picture">
              <img src={step.picture} alt="" />
              <img className="firelit" src={step.picture} alt="" />
            </span>
            <p>
              <b>{step.title}</b> {step.text}
            </p>
          </li>
        ))}
      </ol>
      <footer>
        <p>Stuck? Blow smoke to see where air gets trapped.</p>
        {!canSave && <SaveWarning />}
        <div className="ways-in">
          {next && (
            <a className="main-button" href={benchAddress(next.id)} onClick={onLeave}>
              Light the forge
            </a>
          )}
          <a className="text-link" href={SHELF_ADDRESS} onClick={onLeave}>
            Look around first
          </a>
        </div>
      </footer>
    </main>
  );
}
