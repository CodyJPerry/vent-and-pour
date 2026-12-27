import { useEffect, useState } from 'react';
import { letterShortcuts } from '../letterShortcuts';
import { RulesDialog } from './RulesDialog';

/** Opens the rules over whatever is on screen. H does the same. */
export function RulesButton() {
  const [isOpen, setIsOpen] = useState(false);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      if (event.key.toLowerCase() === 'h' && letterShortcuts.isOn()) setIsOpen(true);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
  return (
    <>
      <button className="text-link" aria-haspopup="dialog" onClick={() => setIsOpen(true)}>
        Rules
      </button>
      {isOpen && <RulesDialog onClose={() => setIsOpen(false)} />}
    </>
  );
}
