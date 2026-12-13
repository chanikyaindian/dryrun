import { Activity, ArrowDown, Copy, ListTree, Maximize, Minimize, Play, Square, Terminal } from 'lucide-react';
import { useLayoutEffect, useRef, useState } from 'react';
import { VisualPicker, type VisualSelection } from './VisualPicker';

export type RunDestination = 'inspect' | 'inspect-fullscreen' | 'watch' | 'output';
type ToolbarProps = {
  source: string; pending: boolean;
  onRun: (destination: RunDestination) => void;
  onStop: () => void; onExitFullscreen?: () => void;
  selection: VisualSelection; onSelection: (selection: VisualSelection) => void;
};
type ConsoleProps = {
  study?: import('react').ReactNode;
  keepStudy?: boolean;
  elapsed?: number; pending: boolean; pendingMessage: string; error: string; output?: string;
  terminalOutput: string;
  prompt: { limit: number; send: (line: string) => boolean } | null;
};

export function WriteToolbar({ source, pending, onRun, onStop, onExitFullscreen, selection, onSelection }: ToolbarProps) {
  const disabled = !source.trim() || pending;
  return <div className="write-toolbar">
    <button className="button primary write-run" data-stopping={pending} type="button" disabled={!source.trim() && !pending}
      onClick={pending ? onStop : () => onRun('output')} title={pending ? 'Stop Python' : 'Run code (Ctrl or Cmd + Enter)'}
      aria-keyshortcuts={pending ? undefined : 'Control+Enter Meta+Enter'}>{pending ? <><Square />Stop</> : <><Play />Run code</>}</button>
    <div className="write-destinations" role="group" aria-label="Visualize execution">
      <button className="button neutral" type="button" disabled={disabled} title="Step through each line with the code and variables side by side" onClick={() => onRun('inspect')}><ListTree />Visualize</button>
      {!onExitFullscreen && <button className="button expand-action" type="button" disabled={disabled}
        aria-label="Visualize in full screen" title="Visualize in full screen (Ctrl or Cmd + Shift + Enter)"
        aria-keyshortcuts="Control+Shift+Enter Meta+Shift+Enter" onClick={() => onRun('inspect-fullscreen')}>
        <Maximize /><span className="expand-label">Visualize in full screen</span><span className="expand-short">Full screen</span>
      </button>}
      <button className="button neutral" type="button" disabled={disabled} title="Follow a guided replay of the algorithm" onClick={() => onRun('watch')}><Activity />Watch</button>
    </div>
    <VisualPicker source={source} selection={selection} onChange={onSelection} dismissOnOutside />
    {onExitFullscreen && <button className="button expand-action write-fullscreen-exit" type="button" aria-label="Exit full screen"
      title="Exit fullscreen (Esc)" onClick={onExitFullscreen}><Minimize />Exit</button>}
  </div>;
}

export function WriteConsole({ study, keepStudy, elapsed, pending, pendingMessage, error, output, terminalOutput, prompt }: ConsoleProps) {
  const terminal = useRef<HTMLDivElement>(null);
  const stdin = useRef<HTMLInputElement>(null);
  const follow = useRef(true);
  const [awayFromLatest, setAwayFromLatest] = useState(false);
  const [copyStatus, setCopyStatus] = useState('');
  const transcript = pending || output === undefined ? terminalOutput : output;
  useLayoutEffect(() => {
    setCopyStatus('');
  }, [transcript]);
  useLayoutEffect(() => {
    if (!transcript) {
      follow.current = true;
      setAwayFromLatest(false);
    }
    if (terminal.current && (follow.current || prompt)) terminal.current.scrollTop = transcript || prompt ? terminal.current.scrollHeight : 0;
  }, [transcript, prompt]);
  useLayoutEffect(() => {
    if (!prompt) return;
    stdin.current?.focus({ preventScroll: true });
    if (matchMedia('(max-width: 760px)').matches) stdin.current?.scrollIntoView({ block: 'nearest' });
  }, [prompt]);

  return <section className="write-output" aria-label="Output" aria-describedby="write-output-heading">
    <div className="terminal-heading">
      <h2 id="write-output-heading"><Terminal aria-hidden="true" />Console</h2>
      <div className="terminal-tools">
        {!pending && !error && elapsed !== undefined && <span className="elapsed" title="Time including Python startup, excluding waits for input">{elapsed < 1000 ? elapsed + ' ms' : (elapsed / 1000).toFixed(2) + ' s'}</span>}
        <span className="console-status" role="status" data-pending={pending}>
          {copyStatus || (pending ? pendingMessage : error ? error === 'Run stopped.' ? 'Stopped' : 'Error' : output !== undefined ? 'Finished' : 'Ready')}
        </span>
        {!!transcript && !pending && <button className="icon-button" type="button" aria-label="Copy console output" title="Copy console output" onClick={async () => {
          try { await navigator.clipboard.writeText(transcript); setCopyStatus('Copied'); }
          catch { setCopyStatus('Could not copy'); }
        }}><Copy /></button>}
      </div>
    </div>
    <div ref={terminal} className="terminal-body" tabIndex={0} aria-label="Console transcript" onScroll={event => {
      const { scrollHeight, scrollTop, clientHeight } = event.currentTarget;
      follow.current = scrollHeight - scrollTop - clientHeight <= 24;
      setAwayFromLatest(!follow.current);
    }}>
      {study && !pending && !error && output === undefined && !transcript ? study :
      <div className={transcript || error ? 'terminal-transcript' : 'terminal-empty'} role="log">
        {transcript && <pre>{transcript}</pre>}
        {pending && !transcript && !prompt && <p className="console-progress">{pendingMessage}</p>}
        {!pending && error && <p className="write-output-error">{error}</p>}
        {!error && !transcript && !pending && <>
          <Terminal aria-hidden="true" />
          {output === '' ? <><strong>Your code printed nothing.</strong><p>Use print() to display a value, or choose Visualize to inspect variables.</p></> :
            <><strong>Run code to see output here.</strong>
              <p>Choose Visualize to step through each line, or Watch for a guided replay.</p></>}
        </>}
      </div>}
      {keepStudy && study && !pending && !error && output !== undefined && <details className="console-study">
        <summary>Explanation and complexity</summary>
        {study}
      </details>}
    </div>
    {awayFromLatest && transcript && !prompt && (!keepStudy || pending) && <button className="button neutral compact terminal-jump" type="button" onClick={() => {
      const body = terminal.current;
      if (!body) return;
      follow.current = true;
      body.scrollTop = body.scrollHeight;
      setAwayFromLatest(false);
      body.focus({ preventScroll: true });
    }}><ArrowDown />Show latest output</button>}
    {prompt && <form className="terminal-input" onSubmit={event => {
      event.preventDefault();
      if (stdin.current) prompt.send(stdin.current.value);
    }}>
      <label className="sr-only" htmlFor="terminal-stdin">Terminal input</label>
      <span aria-hidden="true">›</span>
      <input id="terminal-stdin" ref={stdin} placeholder="Type a value and press Enter" autoComplete="off" spellCheck={false} maxLength={prompt.limit} />
      <button className="button compact neutral" type="submit">Send</button>
    </form>}
  </section>;
}
