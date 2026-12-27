import type { Action } from './benchState';

const SHORTCUTS: Record<string, Action> = {
  a: { type: 'move', move: 'left' },
  d: { type: 'move', move: 'right' },
  w: { type: 'move', move: 'away' },
  s: { type: 'move', move: 'toward' },
  q: { type: 'move', move: 'turnRight' },
  e: { type: 'move', move: 'turnLeft' },
  b: { type: 'toggleSmoke' },
  p: { type: 'pour' },
  '[': { type: 'cutBy', rows: -1 },
  ']': { type: 'cutBy', rows: 1 },
  arrowleft: { type: 'moveCursor', columns: -1, rows: 0 },
  arrowright: { type: 'moveCursor', columns: 1, rows: 0 },
  arrowup: { type: 'moveCursor', columns: 0, rows: -1 },
  arrowdown: { type: 'moveCursor', columns: 0, rows: 1 },
  ' ': { type: 'tapCursor' },
  enter: { type: 'tapCursor' },
};
const HOLD_TO_REPEAT = ['moveCursor', 'cutBy'];

/** Letters and brackets, which players can turn off. */
const isLetterKey = (key: string) => key.length === 1 && key !== ' ';

/** The action for a key press, or null when the browser or the focused control should have the key. */
export function shortcutFor(event: KeyboardEvent, hasLetters: boolean): Action | null {
  if (event.ctrlKey || event.metaKey || event.altKey) return null;
  const key = event.key.toLowerCase();
  if (isLetterKey(key) && !hasLetters) return null;
  const action = SHORTCUTS[key];
  if (!action || (event.repeat && !HOLD_TO_REPEAT.includes(action.type))) return null;

  const focused = event.target instanceof Element ? event.target : null;
  // The slider moves with the arrow keys, and buttons and links are pressed with Space or Enter.
  if (key.startsWith('arrow') && focused?.closest('input')) return null;
  if (action.type === 'tapCursor' && focused?.closest('button, input, a')) return null;
  return action;
}
