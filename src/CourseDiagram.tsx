import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import type { Example, Pattern } from './courseData';
import { basics, walkthroughs, type Frame } from './courseFrames';

type Lesson = Example | Pattern;
const move = (x: number, y: number) => ({ transform: 'translate(' + x + 'px,' + y + 'px)' });

function Graph({ id, frame }: { id: string; frame: Frame }) {
  const tree = id === 'backtracking';
  const nodes: [string, number, number][] = tree
    ? [['∅',240,30], ['∅',128,109], ['a',352,109], ['∅',68,190], ['b',188,190], ['a',292,190], ['ab',412,190]]
    : [['A',70,91], ['B',214,40], ['C',214,142], ['D',358,40]];
  const edges = tree ? [[0,1],[0,2],[1,3],[1,4],[2,5],[2,6]] : [[0,1],[0,2],[1,3]];
  const [,x,y] = nodes[frame.active[0]];
  return <svg viewBox={tree ? '0 0 480 224' : '0 0 480 184'} className="map-graph">
    {edges.map(([a,b]) => <path key={b} d={'M' + nodes[a][1] + ' ' + nodes[a][2] + 'L' + nodes[b][1] + ' ' + nodes[b][2]}/>)}
    {nodes.map(([label,cx,cy], i) => {
      const active = frame.active.includes(i);
      const visited = frame.visited?.includes(i);
      return <g key={i} style={move(cx,cy)}>
        <circle r="23" data-active={active} data-visited={visited}/>
        <text y="7" textAnchor="middle">{label}</text>
        {!tree && (visited || active) && <text x="34" y="6" className="map-tag">
          {(id === 'bfs' ? ['d=0','d=1','d=1','d=2'] : ['1st','2nd','4th','3rd'])[i]}
        </text>}
      </g>;
    })}
    <circle className="map-ring" r="29" style={move(x,y)}/>
  </svg>;
}

function Intervals({ greedy, index, frame }: { greedy: boolean; index: number; frame: Frame }) {
  const merged = !greedy && index >= 3;
  const spans = greedy ? [[1,3],[2,5],[3,4],[4,6]] : [[1,merged ? 5 : 4],[3,5],[7,9]];
  const order = greedy ? [0,2,1,3] : index === 0 ? [1,2,0] : merged ? [0,0,1] : [0,1,2];
  const scale = greedy ? 69 : 48;
  return <svg viewBox="0 0 480 178" className="map-graph">
    {Array.from({ length: greedy ? 6 : 9 }, (_, i) => <g key={i} style={move(40 + i * scale,0)}>
      <path className="guide" d="M0 26V168" /><text y="17" textAnchor="middle" className="map-tag">{i + 1}</text>
    </g>)}
    {spans.map(([from,to], i) => {
      const skipped = greedy && index >= 3 && i === 1;
      const width = (to - from) * scale;
      return <g key={i} style={{ ...move(40 + (from - 1) * scale, 45 + order[i] * 35), opacity: merged && i === 1 ? 0 : 1 }}>
        <rect width={width} y="-11" height="22" rx="5" data-active={frame.active.includes(i)} data-skipped={skipped}/>
        {greedy && <text className="map-tag" y="6" x={width + 10}>{skipped ? 'skip' : frame.active.includes(i) && 'take'}</text>}
      </g>;
    })}
  </svg>;
}

function Storage({ heap, values, stored }: { heap: boolean; values: string[]; stored: number[] }) {
  const position = (slot: number) => heap ? move(265 - slot * 65, 201 + slot * 56) : move(200 + slot * 67, 217);
  return <g>
    <text x="20" y="210" className="map-tag">{heap ? 'Min-heap' : 'Stack'}</text>
    {!heap && <text x="20" y="235" className="map-tag">indices →</text>}
    {heap && <>
      <path d="M200 257L265 201" opacity={stored.length > 1 ? 1 : 0}/>
      <text x="303" y="207" className="map-tag">← root</text>
    </>}
    {values.map((value,i) => {
      const slot = stored.indexOf(i);
      return <g key={i} style={{ ...position(slot), opacity: slot < 0 ? 0 : 1 }}>
        {heap ? <circle r="23" data-visited="true"/> :
          <rect x="-28" y="-25" width="56" height="50" rx="7" data-visited="true"/>}
        <text y="7" textAnchor="middle">{heap ? value : i}</text>
      </g>;
    })}
    {!heap && !stored.length && <text x="177" y="221" className="map-tag">empty</text>}
  </g>;
}

function Cells({ item, frame }: { item: Lesson; frame: Frame }) {
  const loop = item.id === 'fast-slow-pointers';
  const labels = 'cells' in item ? item.cells.map((_, i) => String(i)) : basics[item.id].labels;
  const values = frame.values ?? ('cells' in item ? item.cells : []);
  const stride = 456 / labels.length;
  const x = (i: number) => 12 + stride * (i + .5);
  const width = Math.min(stride - (loop ? 38 : 12), 116);
  const band = frame.band;
  const markers = frame.markers ?? (frame.active.length === 1 ? { '': frame.active[0] } : {});
  const heap = item.id === 'heap-top-k';
  const height = frame.stored ? (heap ? 289 : 256) : loop ? 200 : 156;
  return <svg className="map-graph" viewBox={'0 0 480 ' + height}>
    {loop && <path d="M411 60V28H183V56M175 47L183 57L191 47"/>}
    {band && <rect className="map-band" style={move(x(band[0]) - width/2 - 5,53)}
      width={(band[1] - band[0]) * stride + width + 10} height="76" rx="13"/>}
    {labels.map((label,i) => <g key={i} style={move(x(i),91)}>
      <rect x={-width/2} y="-31" width={width} height="62" rx="9" data-active={frame.active.includes(i)} data-visited={frame.visited?.includes(i)}/>
      <text key={values[i]} className="map-value" y="8" textAnchor="middle">{values[i] ?? '·'}</text>
      {loop ? i < 3 && <text x={stride/2} y="6" textAnchor="middle">→</text> :
        <text y="60" textAnchor="middle" className="map-tag">{label}</text>}
    </g>)}
    {frame.stored && <Storage heap={heap} values={values} stored={frame.stored}/>}
    {Object.entries(markers).map(([name,i]) => <g key={name} className="map-pin" style={move(x(i),loop ? (name === 'slow' ? 150 : 180) : 25)}>
      <text textAnchor="middle">{name}</text>
      {!loop && <path d="M-6 12H6L0 20Z"/>}
    </g>)}
  </svg>;
}

export function LessonScene({ item, index }: { item: Lesson; index: number }) {
  const { id } = item;
  const frame = (walkthroughs[id] ?? basics[id].frames)[index];
  return <div className="map-picture">
    <div aria-hidden="true" className="map-stage">
      {['bfs','dfs','backtracking'].includes(id) ? <Graph id={id} frame={frame}/> :
        ['greedy','sorting-intervals'].includes(id) ? <Intervals greedy={id === 'greedy'} frame={frame} index={index}/> :
        <Cells item={item} frame={frame}/>}
    </div>
    <samp>{frame.state}</samp>
  </div>;
}

export function CourseDiagram({ item }: { item: Lesson }) {
  const frames = walkthroughs[item.id] ?? basics[item.id].frames;
  const last = frames.length - 1;
  const figure = useRef<HTMLElement>(null);
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const running = playing && visible && index < last;
  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const pause = () => { if (motion.matches) setPlaying(false); };
    let inView = !window.IntersectionObserver;
    const sync = () => setVisible(inView && !document.hidden);
    const observer = window.IntersectionObserver && new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting && entry.intersectionRatio >= .3;
      sync();
    }, { threshold: [.3] });
    observer?.observe(figure.current!);
    sync();
    setPlaying(!motion.matches && !!observer);
    motion.addEventListener('change', pause);
    document.addEventListener('visibilitychange', sync);
    return () => {
      observer?.disconnect();
      motion.removeEventListener('change', pause);
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);
  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => setIndex(index + 1), 3300 / speed);
    return () => window.clearTimeout(timer);
  }, [index, running, speed]);

  function seek(next: number) {
    setPlaying(false);
    setIndex(next);
  }
  const action = index === last ? 'Replay' : playing ? 'Pause' : 'Play';
  return <figure className="map-figure" ref={figure} aria-label={item.title + ' walkthrough'}>
    <LessonScene item={item} index={index}/>
    <figcaption>
      <div className="map-note" aria-live={running ? 'off' : 'polite'}>
        {frames.map((frame,i) => <span key={i} aria-hidden={index !== i}>{frame.note}</span>)}
      </div>
      <div className="map-controls">
        <button type="button" aria-label="Previous step" disabled={index === 0} onClick={() => seek(index - 1)}><ChevronLeft size={19}/></button>
        <button type="button" className="map-play" aria-label={action} title={action} onClick={() => {
          if (index === last) setIndex(0);
          setPlaying(index === last || !playing);
        }}>
          {index === last ? <RotateCcw size={17}/> : playing ? <Pause size={16} fill="currentColor"/> : <Play size={16} fill="currentColor"/>}
        </button>
        <button type="button" aria-label="Next step" disabled={index === last} onClick={() => seek(index + 1)}><ChevronRight size={19}/></button>
        <input type="range" aria-label="Animation step" min={1} max={frames.length} value={index + 1} onChange={e => seek(Number(e.target.value) - 1)}/>
        <span>{index + 1} / {frames.length}</span>
        <select aria-label="Playback speed" value={speed} onChange={e => setSpeed(Number(e.target.value))}>
          {[.5,1,1.5,2].map(rate => <option key={rate} value={rate}>{rate}×</option>)}
        </select>
      </div>
    </figcaption>
  </figure>;
}
