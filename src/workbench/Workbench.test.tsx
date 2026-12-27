import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { type Relic, moldFrom } from '../relics';
import type { Workbench as Bench } from './benchState';
import Workbench from './Workbench';

// The test browser can't draw 3D, so the scene only reports what it was given.
const scene = vi.hoisted(() => ({ current: null as null | { bench: Bench; onTap: (block: string) => void } }));
vi.mock('./MoldScene', () => ({
  default: (props: { bench: Bench; onTap: (block: string) => void }) => {
    scene.current = props;
    return null;
  },
}));

const relic: Relic = {
  id: 'test',
  name: 'The Test',
  tier: 'Easy',
  commission: 'Make it well.',
  customer: 'A tester',
  metal: 'bronze',
  vents: 1,
  mold: moldFrom([['#.#', '...'], ['###', '#..']]),
};
const bench = () => scene.current!.bench;
const press = (key: string, target: Element | Window = window, more = {}) => fireEvent.keyDown(target, { key, ...more });
const status = () => screen.getByRole('status').textContent;
const finishPouring = () => act(() => vi.runAllTimers());
const button = (name: RegExp) => screen.getByRole<HTMLButtonElement>('button', { name });

const onCast = vi.fn();

beforeEach(() => {
  onCast.mockClear();
  vi.useFakeTimers();
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  render(<Workbench relic={relic} onward={{ address: '#/next', label: 'Next: The Other', isLast: false }} onCast={onCast} />);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test('names the relic, its customer, its metal and its vents', () => {
  expect(screen.getByText('Make it well.')).toBeTruthy();
  expect(screen.getByText('A tester')).toBeTruthy();
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('The Test');
  expect(screen.getByText('Bronze flows anywhere')).toBeTruthy();
  expect(screen.getByText('Vents 0 of 1')).toBeTruthy();
});

test('several taps before the next draw all count, in order', () => {
  const { onTap } = scene.current!;
  act(() => {
    onTap('0,1,0');
    onTap('2,1,0');
    onTap('0,1,0');
    onTap('1,0,0');
  });
  expect(bench().holes).toEqual({ pour: '1,0,0', vents: ['2,1,0'] });
});

test('can be played from drilling to a cast relic, then started again', () => {
  expect(button(/Pour/).disabled).toBe(true);
  act(() => scene.current!.onTap('0,1,0'));
  act(() => scene.current!.onTap('2,1,0'));
  fireEvent.click(button(/Pour/));
  expect(status()).toBe('Pouring. Watch where the metal climbs.');
  const controls = within(screen.getByRole('contentinfo')).getAllByRole<HTMLButtonElement>('button');
  expect(controls.every(({ disabled }) => disabled)).toBe(true);
  expect(screen.getByRole<HTMLInputElement>('slider').disabled).toBe(true);
  finishPouring();
  expect(status()).toBe('Cast on the first pour.');
  expect(onCast.mock.calls).toEqual([['test', 1]]);
  expect(screen.queryByRole('button', { name: /Tip left/ })).toBeNull();
  expect(screen.getByRole('img', { name: 'The Test, cast in bronze' })).toBeTruthy();
  expect(document.activeElement).toBe(screen.getByRole('link', { name: 'Next: The Other' }));
  expect(screen.getByRole('link', { name: 'Next: The Other' }).getAttribute('href')).toBe('#/next');
  fireEvent.click(button(/Cast it again/));
  expect(bench().phase).toBe('planning');
  expect(screen.queryByRole('link', { name: 'Next: The Other' })).toBeNull();
});

test('a failed pour says why, keeps the hole and can be tried again', () => {
  act(() => scene.current!.onTap('0,1,0'));
  fireEvent.click(button(/Pour/));
  finishPouring();
  expect(status()).toContain('Trapped air kept the metal out of 1 block.');
  expect(bench().holes.pour).toBe('0,1,0');
  expect(onCast).not.toHaveBeenCalled();
  act(() => scene.current!.onTap('2,1,0'));
  expect(button(/Pour/).disabled).toBe(false);
  fireEvent.click(button(/Pour/));
  finishPouring();
  expect(status()).toBe('Cast on pour 2.');
  expect(onCast.mock.calls).toEqual([['test', 2]]);
});

test('reduced motion shows the result almost at once', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  act(() => scene.current!.onTap('0,1,0'));
  fireEvent.click(button(/Pour/));
  act(() => vi.advanceTimersByTime(150));
  expect(bench().phase).toBe('failed');
});

test('sound can be turned off, and the next visit remembers', () => {
  const sound = () => screen.getByRole('switch', { name: 'Sound' });
  expect(sound().getAttribute('aria-checked')).toBe('true');
  fireEvent.click(sound());
  expect(sound().getAttribute('aria-checked')).toBe('false');
  expect(localStorage.getItem('vent-and-pour.sound')).toBe('off');
  fireEvent.click(sound());
  expect(localStorage.getItem('vent-and-pour.sound')).toBe('on');
});

describe('the rules', () => {
  const dialog = () => screen.queryByRole('dialog', { name: 'Rules of the forge' });

  test('open with the button or H, and close again', () => {
    fireEvent.click(button(/Rules/));
    expect(dialog()).toBeTruthy();
    fireEvent.click(button(/Back to work/));
    expect(dialog()).toBeNull();
    press('h');
    expect(dialog()).toBeTruthy();
  });

  test('keep every key away from the mold while they’re open', () => {
    press('h');
    press('a');
    press('ArrowRight');
    press('Escape');
    expect(bench().lastMove).toBeNull();
    expect(bench().cursor).toBeNull();
    expect(location.hash).toBe('');
  });

  test('can turn letter shortcuts off, and the next visit remembers', () => {
    const letters = () => screen.getByRole<HTMLInputElement>('switch', { name: 'Letter shortcuts' });
    expect(button(/Tip left/).title).toBe('Tip left (A)');
    press('h');
    fireEvent.click(letters());
    expect(letters().checked).toBe(false);
    expect(localStorage.getItem('vent-and-pour.letters')).toBe('off');
    expect(screen.queryByText('A W S D')).toBeNull();
    fireEvent.click(button(/Back to work/));

    for (const key of ['a', 'q', '[', 'b', 'h', 'ArrowRight', ' ', 'p']) press(key);
    expect(bench()).toMatchObject({ lastMove: null, cut: 1, smoke: 'none', phase: 'planning' });
    expect(bench().holes.pour).not.toBeNull();
    expect(dialog()).toBeNull();
    expect(button(/Tip left/).title).toBe('Tip left');
    expect(screen.getByRole('application').getAttribute('aria-label')).not.toContain('A W S D');

    fireEvent.click(button(/Rules/));
    fireEvent.click(letters());
    fireEvent.click(button(/Back to work/));
    press('a');
    expect(bench().lastMove?.move).toBe('left');
  });
});

test('smoke turns on and off with the button or B, and its advice is announced', () => {
  fireEvent.click(button(/Blow smoke/));
  expect(status()).toContain('2 dead ends still closed');
  fireEvent.click(button(/Clear smoke/));
  expect(status()).toContain('Blow smoke to find the dead ends');
  press('b');
  expect(button(/Clear smoke/)).toBeTruthy();
});

describe('downloading', () => {
  const cast = () => {
    act(() => scene.current!.onTap('0,1,0'));
    act(() => scene.current!.onTap('2,1,0'));
    fireEvent.click(button(/Pour/));
    finishPouring();
  };

  test('saves the print file, and says its name and size', () => {
    const files: Blob[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.download).toBe('test.stl');
    });
    URL.createObjectURL = (file) => `blob:${files.push(file as Blob)}`;
    URL.revokeObjectURL = () => {};
    cast();
    fireEvent.click(button(/Download STL/));
    expect(files).toHaveLength(1);
    expect(files[0].size).toBeGreaterThan(84);
    expect(HTMLAnchorElement.prototype.click).toHaveBeenCalledOnce();
    expect(screen.getByText('Look for test.stl in your downloads. It prints at 24 × 16 × 16 mm.')).toBeTruthy();
    vi.restoreAllMocks();
  });

  test('says so when the file can’t be made', () => {
    URL.createObjectURL = () => {
      throw new Error('Blocked');
    };
    cast();
    fireEvent.click(button(/Download STL/));
    expect(screen.getByText(/The file couldn’t be made/)).toBeTruthy();
  });
});

describe('keys', () => {
  test('tip, turn, cut and pour', () => {
    press('A');
    expect(bench().lastMove?.move).toBe('left');
    press('q');
    expect(bench().lastMove?.move).toBe('turnRight');
    const before = bench().cut;
    press('[');
    expect(bench().cut).toBe(before - 1);
    press('ArrowRight');
    press(' ');
    expect(bench().holes.pour).not.toBeNull();
    press('p');
    expect(bench().phase).not.toBe('planning');
  });

  test('arrows on the cut slider leave the drill spot alone', () => {
    press('ArrowLeft', screen.getByRole('slider'));
    expect(bench().cursor).toBeNull();
  });

  test('Space on a button presses only that button', () => {
    press('ArrowRight');
    press(' ', button(/Tip left/));
    expect(bench().holes.pour).toBeNull();
  });

  test('Escape returns to the shelf', () => {
    press('Escape');
    expect(location.hash).toBe('#/');
    location.hash = '';
  });

  test('Enter follows the link to the next relic', () => {
    act(() => scene.current!.onTap('0,1,0'));
    act(() => scene.current!.onTap('2,1,0'));
    press('p');
    finishPouring();
    // False would mean the game took the key, so the browser would ignore the link.
    expect(press('Enter', screen.getByRole('link', { name: 'Next: The Other' }))).toBe(true);
  });

  test('choosing a spot after pressing a button lets Space drill it', () => {
    button(/Tip left/).focus();
    press('ArrowRight', document.activeElement!);
    press(' ', document.activeElement!);
    expect(bench().holes.pour).not.toBeNull();
  });

  test('browser shortcuts and held letters are left alone', () => {
    press('d', window, { metaKey: true });
    press('d', window, { repeat: true });
    expect(bench().lastMove).toBeNull();
  });
});

test('the cut slider says which row is open', () => {
  const slider = screen.getByRole('slider');
  fireEvent.change(slider, { target: { value: '0' } });
  expect(bench().cut).toBe(2);
  expect(slider.getAttribute('aria-valuetext')).toBe('Whole stone');
  fireEvent.change(slider, { target: { value: '2' } });
  expect(bench().cut).toBe(0);
  expect(slider.getAttribute('aria-valuetext')).toBe('Row 2 of 2');
});

describe('swiping', () => {
  const swipe = (x: number, y: number) => {
    const stage = screen.getByRole('application');
    fireEvent.pointerDown(stage, { clientX: 200, clientY: 200, isPrimary: true });
    fireEvent.pointerUp(stage, { clientX: 200 + x, clientY: 200 + y, isPrimary: true });
  };

  test.each([
    ['left', -90, 10],
    ['right', 90, 10],
    ['away', 10, -90],
    ['toward', 10, 90],
  ])('%s tips the mold that way', (move, x, y) => {
    swipe(x, y);
    expect(bench().lastMove?.move).toBe(move);
  });

  test('a short drag does nothing', () => {
    swipe(40, 0);
    expect(bench().lastMove).toBeNull();
  });
});
