import { type Workbench, isSmokeShowing } from './benchState';

export type SoundName = 'choose' | 'drill' | 'refuse' | 'tip' | 'smoke' | 'pour' | 'fail' | 'cast';

const countHoles = ({ holes }: Workbench) => (holes.pour ? 1 : 0) + holes.vents.length;

/** The sound for a change on the workbench. Working from what changed means every sound has something to see. */
export function soundCue(before: Workbench, after: Workbench): SoundName | null {
  if (after.phase !== before.phase) {
    if (after.phase === 'pouring') return 'pour';
    if (after.phase === 'failed') return 'fail';
    if (after.phase === 'cast') return 'cast';
  }
  if (after.refusals > before.refusals) return 'refuse';
  if (after.lastMove && after.lastMove !== before.lastMove) return 'tip';
  if (isSmokeShowing(after) && !isSmokeShowing(before)) return 'smoke';
  if (countHoles(after) > countHoles(before)) return 'drill';
  // Filling a hole in, or moving the chosen spot.
  if (after.cursor && (countHoles(after) < countHoles(before) || after.cursor !== before.cursor)) return 'choose';
  return null;
}
