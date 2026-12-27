import { useSyncExternalStore } from 'react';
import type { SavedSwitch } from './savedSwitch';

export const useSwitch = (saved: SavedSwitch) => useSyncExternalStore(saved.subscribe, saved.isOn);
