import { ChartNoAxesColumn, Network } from 'lucide-react';
import { CallTree } from './CallTree';
import type { Replay, Step } from './workspace';
import type { VisualSelection } from './VisualPicker';

export type PlaybackView = 'visuals' | 'calls';

export function PlaybackTabs({ id, view, onChange }: { id: string; view: PlaybackView; onChange: (view: PlaybackView) => void }) {
  const views = ['visuals', 'calls'] as const;
  return <div className="playback-views" role="tablist" aria-label="Playback view">
    {views.map((value, index) => <button key={value} id={id + '-' + value} aria-controls={id + '-' + value + '-panel'} type="button" role="tab" aria-selected={value === view}
      tabIndex={value === view ? 0 : -1} onClick={() => onChange(value)}
      onKeyDown={event => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        event.stopPropagation();
        const target = views[event.key === 'Home' ? 0 : event.key === 'End' ? 1 : 1 - index];
        onChange(target);
        document.getElementById(id + '-' + target)?.focus();
      }}>
      {value === 'visuals' ? <ChartNoAxesColumn aria-hidden="true" /> : <Network aria-hidden="true" />}
      {value === 'visuals' ? 'Visualization' : 'Call tree'}
    </button>)}
  </div>;
}

export function CallTreePanel({ id, replay, index, motion, speed, fit, onFit, beat }: {
  id: string; replay: Replay | null; index: number; motion: boolean; speed: number; fit: boolean; onFit: (fit: boolean) => void;
  beat?: Parameters<typeof CallTree>[0]['beat'];
}) {
  return <section className="call-tree-panel" id={id + '-calls-panel'} role="tabpanel" aria-labelledby={id + '-calls'}>
    {replay?.watch.calls.length ? <>
      <CallTree replay={replay} index={index} beat={beat} zoom={1} fit={fit} moving={motion} speed={speed} />
      <div className="tree-controls">
        <button className="button neutral compact" type="button" aria-pressed={fit} onClick={() => onFit(true)}>Fit tree</button>
        <button className="button neutral compact" type="button" aria-pressed={!fit} onClick={() => onFit(false)}>Follow active call</button>
      </div>
    </> : <p className="scene-empty">{replay ? 'This run has no Python function calls.' : 'Run Python code to see its function calls.'}</p>}
  </section>;
}

export function pickedValues(step: Step | undefined, selection: VisualSelection) {
  if (!selection?.length || !step) return [];
  const scope = Object.assign(Object.create(null), ...step.F.map(frame => frame.v)) as Step['F'][number]['v'];
  return selection.filter(name => Object.hasOwn(scope, name)).map(name => [name, scope[name]] as const);
}
