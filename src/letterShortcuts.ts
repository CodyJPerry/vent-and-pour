import { createSavedSwitch } from './savedSwitch';

/** Voice control can type stray letters, so players can turn the letter keys off. Every one has a button too. */
export const letterShortcuts = createSavedSwitch(() => localStorage, 'vent-and-pour.letters');
