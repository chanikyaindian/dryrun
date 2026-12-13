import { Keyboard, X } from 'lucide-react';
import { useEffect, useRef } from 'react';

const commands = [
  ['Search examples', '/'],
  ['Run Python in the editor', 'Ctrl / ⌘', 'Enter'],
  ['Find or replace', 'Ctrl / ⌘', 'F'],
  ['Go to line', 'Alt', 'G'],
  ['Toggle comment', 'Ctrl / ⌘', '/'],
  ['Show code suggestions', 'Ctrl', 'Space'],
  ['Visualize in full screen', 'Ctrl / ⌘', 'Shift', 'Enter'],
  ['Play or pause', 'Space or K'],
  ['Slower or faster', '[', ']'],
  ['Toggle full screen', 'F'],
  ['Previous or next step', '←', '→'],
  ['First or last step', 'Home', 'End'],
  ['Leave full screen', 'Esc'],
];

export function Shortcuts({ onOpen }: { onOpen: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  function open() {
    onOpen();
    dialog.current?.showModal();
  }
  useEffect(() => {
    function keyboard(event: KeyboardEvent) {
      if (event.defaultPrevented || event.key !== '?' || event.metaKey || event.altKey || event.ctrlKey ||
        document.querySelector('dialog[open], [aria-modal="true"]:not([hidden])') ||
        (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]'))) return;
      event.preventDefault();
      open();
    }
    document.addEventListener('keydown', keyboard);
    return () => document.removeEventListener('keydown', keyboard);
  });
  return <>
    <button type="button" className="icon-button" title="Keyboard shortcuts (?)" aria-label="Keyboard shortcuts" onClick={open}><Keyboard /></button>
    <dialog ref={dialog} className="shortcut-dialog" aria-labelledby="shortcuts-title" onClick={event => {
      if (event.target === dialog.current) dialog.current.close();
    }}>
      <div>
        <header><h2 id="shortcuts-title">Keyboard shortcuts</h2>
          <button className="icon-button" aria-label="Close shortcuts" onClick={() => dialog.current?.close()}><X /></button>
        </header>
        {commands.map(([label, ...keys]) => <p key={label}><span>{label}</span>{keys.map(key => <kbd key={key}>{key}</kbd>)}</p>)}
        <small>Playback shortcuts work outside the editor and controls. Press Esc, then Tab to leave the editor.</small>
      </div>
    </dialog>
  </>;
}
