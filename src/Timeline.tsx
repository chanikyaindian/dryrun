import { ChevronLeft, ChevronRight, Gauge, Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { currentLine, playbackSpeeds, type Playback, type Replay } from './workspace';

type ControlsProps = {
  replay?: Replay | null; cursor: number; stepIndex: number; playing: boolean; pending?: boolean; watch?: boolean; highlights?: boolean;
  speed: number; onSpeed: (speed: number) => void; onSeek: (index: number) => void;
  onStep: (direction: number) => void; onPlay: () => void; onPause: () => void;
};

export function PlayerControls({ replay, cursor, stepIndex, playing, pending, watch, highlights, speed, onSpeed, onSeek, onStep, onPlay, onPause }: ControlsProps) {
  const beats = highlights ? replay?.watch.beats : undefined;
  const count = beats?.length ?? replay?.steps.length ?? 0;
  const max = Math.max(0, count - 1);
  const disabled = !max || pending;
  const offset = beats?.length ? 1 : 0;
  const unit = highlights ? 'Highlight' : 'Step';
  const kind = highlights ? 'event' : 'step';
  const [started, setStarted] = useState(playing);
  useEffect(() => { if (playing) setStarted(true); }, [playing]);
  const label = playing ? 'Pause' : cursor === max && max ? 'Replay' : started && cursor > 0 ? 'Resume' : 'Play';
  const Icon = playing ? Pause : label === 'Replay' ? RotateCcw : Play;
  const indexAt = (n: number) => beats?.[n]?.index ?? n;
  const lineAt = (n: number, index = indexAt(n)) => {
    const beat = beats?.[n];
    const step = replay?.steps[index];
    if (step?.error || step?.exc) return step.l;
    return beat?.decision?.line ?? beat?.topic?.line ?? currentLine(step, replay?.steps[index - 1]);
  };
  const atStart = stepIndex <= indexAt(0);
  const seek = (n: number) => onSeek(indexAt(n));
  const [preview, setPreview] = useState<number>();
  const jumpButton = useRef<HTMLButtonElement>(null);
  const [jumping, setJumping] = useState(false);
  const line = lineAt(cursor, stepIndex);
  const progress = max ? cursor / max * 100 : 0;
  const text = unit + ' ' + (cursor + offset) + ' of ' + (max + offset);
  const showPreview = preview !== undefined && preview <= max && !disabled;
  return <>
    <div className="player-transport">
      <button type="button" className="icon-button bookend" aria-label={'First ' + kind} title={'First ' + kind + ' (Home)'}
        disabled={atStart || pending} onClick={() => seek(0)}><SkipBack /></button>
      <button type="button" className="icon-button" aria-label={'Previous ' + kind} title={'Previous ' + kind + ' (←)'}
        disabled={atStart || pending} onClick={() => onStep(-1)}><ChevronLeft /></button>
      <button type="button" className="player-toggle" aria-label={label} aria-keyshortcuts="K Space"
        title={label + ' (Space or K)'} disabled={disabled} onClick={onPlay}>
        <Icon fill={label === 'Replay' ? 'none' : 'currentColor'} /><span>{label}</span>
      </button>
      <button type="button" className="icon-button" aria-label={'Next ' + kind} title={'Next ' + kind + ' (→)'}
        disabled={cursor >= max || pending} onClick={() => onStep(1)}><ChevronRight /></button>
      <button type="button" className="icon-button bookend" aria-label={'Last ' + kind} title={'Last ' + kind + ' (End)'}
        disabled={cursor >= max || pending} onClick={() => seek(max)}><SkipForward /></button>
    </div>
    <div className="player-track">
      <div className="player-position">
        {jumping && !disabled ? <form onBlur={event => {
          if (!event.currentTarget.contains(event.relatedTarget)) setJumping(false);
        }} onSubmit={event => {
          event.preventDefault();
          seek(Number(new FormData(event.currentTarget).get('position')) - offset);
          setJumping(false);
          requestAnimationFrame(() => jumpButton.current?.focus());
        }}>
          <input autoFocus name="position" type="number" inputMode="numeric" aria-label={'Go to ' + kind} required
            defaultValue={cursor + offset} min={offset} max={max + offset} onFocus={event => event.target.select()}
            onKeyDown={event => {
              if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                setJumping(false);
                requestAnimationFrame(() => jumpButton.current?.focus());
              }
            }} />
          <button type="submit" onMouseDown={event => event.preventDefault()}>Go</button>
        </form> : <button type="button" ref={jumpButton} className="jump-position" aria-label={'Jump to ' + kind + ', ' + text}
          title={text + ' · Click to jump'} disabled={disabled} onClick={() => { onPause(); setJumping(true); }}>
          <span className="unit">{unit}</span> <strong style={{ minWidth: String(max + offset).length + 'ch' }}>{cursor + offset}</strong> / {max + offset}
        </button>}
      </div>
      <div className="player-range">
        <input className="playback-scrubber" type="range" aria-label={watch ? 'Watch ' + kind : 'Playback step'}
          aria-valuetext={text + (line ? ', line ' + line : '')} min={0} max={max || 1} value={cursor} disabled={disabled}
          style={{ '--progress': progress + '%' } as CSSProperties}
          onChange={event => seek(Number(event.target.value))} onPointerDown={onPause}
          onPointerMove={event => {
            const box = event.currentTarget.getBoundingClientRect();
            const fraction = (event.clientX - box.left - 8) / Math.max(1, box.width - 16);
            setPreview(Math.round(Math.max(0, Math.min(1, fraction)) * max));
          }} onPointerUp={event => { if (event.pointerType !== 'mouse') setPreview(undefined); }}
          onPointerLeave={() => setPreview(undefined)} onBlur={() => setPreview(undefined)}
          onKeyDown={event => {
            if (event.key === ' ') {
              event.preventDefault();
              if (!event.repeat) onPlay();
            }
          }} />
        {showPreview && <span className="seek-preview" aria-hidden="true" style={{ left: preview / max * 100 + '%' }}>
          {unit} {preview + offset}{lineAt(preview) ? ' · Line ' + lineAt(preview) : ''}
        </span>}
      </div>
      <span className="player-location">{cursor === max && max > 0 ? 'End' : line ? 'Line ' + line : ''}</span>
    </div>
    <label className="player-speed" title="Playback speed ([ slower, ] faster)">
      <Gauge aria-hidden="true" />
      <select aria-label="Playback speed" value={speed} onChange={event => onSpeed(Number(event.target.value))}>
        {playbackSpeeds.map(value => <option key={value} value={value}>{Math.round(2240 / value) / 4}×</option>)}
      </select>
    </label>
  </>;
}

type Props = Omit<ControlsProps, 'replay' | 'stepIndex' | 'cursor' | 'playing' | 'pending' | 'watch' | 'highlights'> & { playback: Playback; exit?: ReactNode };

export function Timeline({ playback, exit, ...actions }: Props) {
  return <footer className="timeline playback-controls" aria-label="Playback controls">
    <PlayerControls key={playback.replay?.id} replay={playback.replay} cursor={playback.index} stepIndex={playback.index}
      playing={playback.playing} pending={playback.pending} {...actions} />
    {exit}
  </footer>;
}
