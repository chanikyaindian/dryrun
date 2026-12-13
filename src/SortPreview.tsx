import { ArrowUpRight, Pause, Play, RotateCcw, StepBack, StepForward } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SAMPLES } from '../js/samples.js';

// A short, deterministic example. Keep each value keyed through swaps so the
// same column travels between positions even when the user reverses a step.
function bubbleFrames(values: number[]) {
  const frames: { values: number[]; pair: number; action: string }[] = [];
  for (let end = values.length - 1; end > 0; end--) {
    for (let i = 0; i < end; i++) {
      const a = values[i], b = values[i + 1];
      frames.push({ values: [...values], pair: i, action: `Compare ${a} and ${b}` });
      if (a > b) {
        [values[i], values[i + 1]] = [b, a];
        frames.push({ values: [...values], pair: i, action: `Swap ${a} and ${b}` });
      }
    }
  }
  return [...frames, { values, pair: -2, action: 'Array sorted' }];
}
const demoValues = [3, 5, 8, 4, 7, 2, 6];
export const demoCode = SAMPLES['Bubble sort'].replace(/^arr = .+/, 'arr = [' + demoValues.join(', ') + ']');
export const frames = bubbleFrames([...demoValues]);
const last = frames.length - 1;

export function SortPreview({ active, onOpen }: { active: boolean; onOpen: () => void }) {
  const [position, setPosition] = useState(2);
  const [playing, setPlaying] = useState(false);
  const frame = frames[position];
  const pair = frame.pair;
  const swapping = frame.action.startsWith('Swap');
  useEffect(() => {
    if (!playing) return;
    if (!active || position === last) { setPlaying(false); return; }
    const timer = setTimeout(() => setPosition(position + 1), 870);
    return () => clearTimeout(timer);
  }, [active, playing, position]);

  return <div className="sort-preview" role="group" aria-label="Interactive bubble sort preview">
    <svg viewBox="0 0 490 216" role="img" aria-label={frame.action + '. Array ' + frame.values.join(', ')}
      stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
      <path fill="var(--preview-star)" d="M48 28q1 15 15 16-14 1-15 16-1-15-15-16 14-1 15-16Zm385 25q1 10 11 11-10 1-11 11-1-10-11-11 10-1 11-11Z" />
      <path d="M74 23v10m-5-5h10M393 22v14m-7-7h14" />
      <path d="M16 181h450" />
      {frame.values.map((value, index) => {
        const height = 14 + value * 13;
        const selected = index === pair || index === pair + 1;
        return <g className="sort-column" key={value} data-active={selected} style={{ transform: `translate(${31 + index * 62}px,181px)` }}>
          <path fill="var(--block-front)" d={`M0 0v-${height}h43V0Z`} />
          <path fill="var(--block-side)" d={`M43 0l11-8v-${height}l-11 8Z`} />
          <path fill="var(--block-top)" d={`M0 -${height}l11-8h43l-11 8Z`} />
          <text x="21.5" y="-12" fill="#211935" fontSize="19" fontWeight="700" stroke="none" textAnchor="middle">{value}</text>
        </g>;
      })}
      {frame.values.map((_, i) => <text key={i} x={53 + i * 62} y="202" textAnchor="middle" fontSize="13" fill="var(--mu)" stroke="none" fontFamily="var(--mono)">{i}</text>)}
      {pair >= 0 && <g transform={`translate(${57 + pair * 62} ${145 - Math.max(frame.values[pair], frame.values[pair + 1]) * 13})`} fill="none" strokeWidth="2.6">
        <path d="M0 0C7-34 55-34 62 0m-71-10L0 0l12-8M50-8L62 0l9-10" />
      </g>}
    </svg>
    <div className="preview-controls">
      <button className="preview-name" type="button" aria-label="Open Bubble sort code" onClick={onOpen} title="Open the five-value example in the editor">Bubble sort <ArrowUpRight /></button>
      <button type="button" aria-label="Previous comparison or swap" disabled={!position} onClick={() => { setPlaying(false); setPosition(position - 1); }}><StepBack /></button>
      <button type="button" className="preview-play" aria-label={playing ? 'Pause preview' : position === last ? 'Replay preview' : 'Play preview'} onClick={() => {
        if (position === last) setPosition(0);
        setPlaying(!playing);
      }}>{playing ? <Pause /> : position === last ? <RotateCcw fill="none" /> : <Play />}</button>
      <button type="button" aria-label="Next comparison or swap" disabled={position === last} onClick={() => { setPlaying(false); setPosition(position + 1); }}><StepForward /></button>
      <span aria-live={playing ? 'off' : 'polite'} data-swap={swapping}>{frame.action}</span>
    </div>
  </div>;
}
