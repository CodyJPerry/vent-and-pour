import { checkDrill, drillTarget } from '../rules/drilling';
import { blocksTooFar } from '../rules/pour';
import { type DeadEnd, closedDeadEnds } from '../rules/smoke';
import { type Workbench, isSmokeShowing } from './benchState';

const FROST = 'frosted blocks are too far for the iron.';

/** The line above the controls. Screen readers announce it when it changes. */
export function statusText(bench: Workbench): string {
  switch (bench.phase) {
    case 'pouring':
      return 'Pouring. Watch where the metal climbs.';
    case 'cast':
      return castText(bench);
    case 'failed':
      return failureText(bench);
    case 'planning':
      return bench.note || (isSmokeShowing(bench) ? smokeText(bench) : nextStepText(bench));
  }
}

function castText({ pours, relic }: Workbench): string {
  if (pours === null) return `Cast in ${relic.metal}.`;
  return pours === 1 ? 'Cast on the first pour.' : `Cast on pour ${pours}.`;
}

function failureText({ result }: Workbench): string {
  const reasons = ['The pour failed.'];
  if (result?.trappedAir.length) {
    const air = count(result.trappedAir.length, 'block');
    reasons.push(`Trapped air kept the metal out of ${air}. It needs a way up and out.`);
  }
  if (result?.setShort.length) {
    reasons.push(`The iron set ${count(result.setShort.length, 'block')} short. Pour closer to the far end.`);
  }
  return reasons.join(' ');
}

function nextStepText(bench: Workbench): string {
  const { holes, relic } = bench;
  if (!holes.pour) return 'Blow smoke to find the dead ends, then pick where to pour.';
  const frost = isFrosted(bench);
  if (holes.vents.length < relic.vents) {
    return `Now pick where the air gets out, or pour as it is.${frost ? ` The ${FROST}` : ''}`;
  }
  return frost
    ? `The ${FROST} Pour from another spot, or tip the mold.`
    : 'Holes are drilled. Pour when you’re ready.';
}

/** Compares dead ends with holes left. It never says which spots to use. */
function smokeText(bench: Workbench): string {
  const { mold, holes } = bench;
  const closed = closedDeadEnds(mold.hollow, holes);
  if (!closed.length) {
    const open = 'Every dead end is open, so no air gets trapped.';
    if (!holes.pour) return `${open} Now pick where to pour.`;
    return isFrosted(bench)
      ? `${open} But the ${FROST} Pour from another spot, or tip the mold.`
      : `${open} Pour when you’re ready.`;
  }

  const frost = isFrosted(bench) ? ` The ${FROST}` : '';
  return deadEndText(bench, closed) + frost;
}

function deadEndText(bench: Workbench, closed: readonly DeadEnd[]): string {
  const { holes, relic } = bench;
  const sealed = closed.filter((end) => !canOpen(bench, end)).length;
  if (sealed) {
    const which = sealed === 1 ? 'A dead end sits' : `${sealed} dead ends sit`;
    return `${which} under stone you can’t drill. Tip the mold and try another side.`;
  }

  const holesLeft = (holes.pour ? 0 : 1) + relic.vents - holes.vents.length;
  const ends = count(closed.length, 'dead end');
  const left = count(holesLeft, 'hole');
  if (closed.length > holesLeft) {
    return holes.pour || holes.vents.length
      ? `${ends} still closed and ${left} left. Move a hole, or tip the mold.`
      : `${ends}, but you can only drill ${left}. Tip the mold and try another side.`;
  }
  const advice =
    closed.length === holesLeft
      ? 'Each dead end needs its own hole.'
      : `Open the dead ${closed.length === 1 ? 'end' : 'ends'}. The spare hole can go anywhere.`;
  return `${ends} still closed, ${left} left. ${advice}`;
}

/** Blocks shown with frost while the player is still choosing holes. */
export function frostedBlocks({ mold, holes, relic }: Workbench): string[] {
  return holes.pour ? blocksTooFar(mold.hollow, holes.pour, relic.metal) : [];
}
const isFrosted = (bench: Workbench) => frostedBlocks(bench).length > 0;

const canOpen = ({ mold }: Workbench, end: DeadEnd) =>
  end.some((id) => drillTarget(mold, id) === id && checkDrill(mold, id) === 'open');

const count = (total: number, thing: string) => `${total || 'no'} ${thing}${total === 1 ? '' : 's'}`;
