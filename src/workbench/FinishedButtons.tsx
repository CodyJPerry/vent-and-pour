import { useEffect, useRef, useState } from 'react';
import { printFile, printFileName, printSize } from '../printFile';
import type { Relic } from '../relics';

interface Props {
  relic: Relic;
  onward: { address: string; label: string };
  onCastAgain: () => void;
}

/** What to do with a finished relic: go on, keep it, or cast it again. */
export function FinishedButtons({ relic, onward, onCastAgain }: Props) {
  const main = useRef<HTMLAnchorElement>(null);
  const [downloadNote, setDownloadNote] = useState('');
  // The controls that had keyboard focus are gone.
  useEffect(() => main.current?.focus({ preventScroll: true }), []);

  const download = () => {
    try {
      const name = printFileName(relic);
      saveFile(name, printFile(relic.mold.hollow));
      setDownloadNote(`Look for ${name} in your downloads. It prints at ${printSize(relic.mold.hollow)}.`);
    } catch {
      setDownloadNote('The file couldn’t be made. Try again, or use a different browser.');
    }
  };

  return (
    <>
      <div className="finished-buttons">
        <a ref={main} className="main-button" href={onward.address}>
          {onward.label}
        </a>
        <button className="second-button" onClick={download}>
          Download STL
        </button>
        <button className="second-button" onClick={onCastAgain}>
          Cast it again
        </button>
      </div>
      <p className="download-note" aria-live="polite">
        {downloadNote}
      </p>
    </>
  );
}

function saveFile(name: string, contents: ArrayBuffer) {
  const url = URL.createObjectURL(new Blob([contents], { type: 'model/stl' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  // The browser needs a moment to start the download.
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
