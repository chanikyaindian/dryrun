import { ListTree, Maximize, Play, Square, Terminal } from 'lucide-react';
import { useLayoutEffect, useRef } from 'react';
import { VisualPicker, type VisualSelection } from './VisualPicker';

export type RunDestination = 'inspect' | 'inspect-fullscreen' | 'watch' | 'output';
type ToolbarProps = {
  source: string; pending: boolean;
  onRun: (destination: RunDestination) => void;
  onStop: () => void;
  selection: VisualSelection; onSelection: (selection: VisualSelection) => void;
};
type ConsoleProps = {
  pending: boolean; pendingMessage: string; error: string; output?: string;
  terminalOutput: string;
  prompt: { limit: number; send: (line: string) => boolean } | null;
};

export function WriteToolbar({ source, pending, onRun, onStop, selection, onSelection }: ToolbarProps) {
  const disabled = !source.trim() || pending;
  return <div className="write-toolbar">
    {pending
      ? <button className="button primary write-run" type="button" onClick={onStop}><Square />Stop</button>
      : <button className="button primary write-run" type="button" disabled={disabled} onClick={() => onRun('output')} title="Ctrl or Cmd + Enter"><Play />Run code</button>}
    <div className="write-destinations" role="group" aria-label="Visualize execution">
      <button className="button neutral" type="button" disabled={disabled} onClick={() => onRun('inspect-fullscreen')}><Maximize />Visualize in full screen</button>
      <button className="button neutral" type="button" disabled={disabled} onClick={() => onRun('inspect')}><ListTree />Visualize</button>
      <button className="button neutral" type="button" disabled={disabled} onClick={() => onRun('watch')}><Play />Watch</button>
    </div>
    <VisualPicker source={source} selection={selection} onChange={onSelection} dismissOnOutside />
  </div>;
}

export function WriteConsole({ pending, pendingMessage, error, output, terminalOutput, prompt }: ConsoleProps) {
  const terminal = useRef<HTMLDivElement>(null);
  const stdin = useRef<HTMLInputElement>(null);
  const follow = useRef(true);
  const transcript = pending || output === undefined ? terminalOutput : output;
  useLayoutEffect(() => {
    if (terminal.current && (follow.current || prompt)) terminal.current.scrollTop = terminal.current.scrollHeight;
  }, [transcript, prompt]);
  useLayoutEffect(() => {
    if (!prompt) return;
    stdin.current?.focus({ preventScroll: true });
    if (matchMedia('(max-width: 760px)').matches) stdin.current?.scrollIntoView({ block: 'nearest' });
  }, [prompt]);

  return <section className="write-output" aria-label="Output" aria-describedby="write-output-heading">
    <div className="terminal-heading">
      <h2 id="write-output-heading"><Terminal aria-hidden="true" />Console</h2>
      <span className="console-status" role="status" data-pending={pending}>
        {pending ? pendingMessage : error ? error === 'Run stopped.' ? 'Stopped' : 'Error' : output !== undefined ? 'Finished' : 'Ready'}
      </span>
    </div>
    <div ref={terminal} className="terminal-body" onScroll={event => {
      const { scrollHeight, scrollTop, clientHeight } = event.currentTarget;
      follow.current = scrollHeight - scrollTop - clientHeight <= 24;
    }}>
      <div className={transcript || error ? 'terminal-transcript' : 'terminal-empty'} role="log">
        {transcript && <pre tabIndex={0}>{transcript}</pre>}
        {!pending && error && <p className="write-output-error">{error}</p>}
        {!error && !transcript && <>
          <Terminal aria-hidden="true" />
          <p>{pending ? prompt ? 'Waiting for input' : 'Running Python' : output === '' ? 'Your code printed nothing.' : 'Run code to see output here.'}</p>
        </>}
      </div>
    </div>
    {prompt && <form className="terminal-input" onSubmit={event => {
      event.preventDefault();
      if (stdin.current) prompt.send(stdin.current.value);
    }}>
      <label className="sr-only" htmlFor="terminal-stdin">Terminal input</label>
      <span aria-hidden="true">›</span>
      <input id="terminal-stdin" ref={stdin} autoComplete="off" spellCheck={false} maxLength={prompt.limit} />
      <button className="button compact neutral" type="submit">Send</button>
    </form>}
  </section>;
}
