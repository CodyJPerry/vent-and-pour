import { useEffect, useRef } from 'react';

/** For the title of a screen. After moving between screens, keyboard focus starts there. */
export function useFocusedTitle(hasMovedOn: boolean) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (hasMovedOn) title.current?.focus();
  }, [hasMovedOn]);
  return title;
}
