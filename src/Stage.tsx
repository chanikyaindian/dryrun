import { FlowValues } from './FlowValues';
import { memo, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { drawStage, resetStage } from '../js/views/stage.js';
import { createStageControls } from '../js/views/interactions.js';
import type { Replay } from './workspace';
import { DecisionState } from './DecisionState';
import { TopicPanel } from './TopicPanel';
import { beatPosition, scopeValue } from './watchModel';
import { pickedValues } from './PlaybackViews';
import type { VisualSelection } from './VisualPicker';
import { rp } from '../js/views/basic.js';
import type { TopicView } from './topicModel';

const renderers = { list: true, card: true, grid: true, iv: true, net: true, nodes: true, heap: true, bits: true, points: true };
type Props = { replay: Replay | null; index: number; focus: string; speed: number; motion: boolean; visible: boolean; onInteract: () => void; desktop: boolean; pinned: ReadonlyMap<string, string>; selection: VisualSelection };
type ArrayCue = NonNullable<TopicView['rows']>[number] & { barDomain?: TopicView['barDomain'] };

export const Stage = memo(function Stage({ replay, index, focus, speed, motion, visible, onInteract, desktop, pinned, selection }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const controls = useRef<ReturnType<typeof createStageControls> | null>(null);
  const run = useRef<number | undefined>(undefined);
  const lastViewed = useRef<Replay['steps'][number] | undefined>(undefined);
  const lastFocus = useRef('');
  const lastPins = useRef(pinned);
  const [notice, announce] = useState('');
  const [plotSize, setPlotSize] = useState('');
  useLayoutEffect(() => {
    if (!visible) return;
    const hostNode = host.current!;
    const observer = new ResizeObserver(([entry]) => {
      if (hostNode.querySelector('.row')) {
        setPlotSize(Math.round(entry.contentRect.width) + 'x' + Math.round(entry.contentRect.height));
      }
    });
    observer.observe(hostNode);
    return () => observer.disconnect();
  }, [visible]);
  const [supportingRun, setSupportingRun] = useState<number>();
  const [supportCount, setSupportCount] = useState(0);
  const showSupporting = supportingRun !== undefined && supportingRun === replay?.id;
  const [hidden, setHidden] = useState<[string, string][]>([]);
  const [summary] = useState(() => {
    const card = document.createElement('div');
    card.className = 'obj summary-card';
    card.dataset.vizId = 'summary';
    card.dataset.vizPriority = '4';
    return card;
  });
  const model = selection === null && desktop ? replay?.watch.backtracking : undefined;
  const showDecision = Boolean(model?.states[index]);
  const candidate = replay?.watch.topic;
  const topic = visible && !focus && (desktop || candidate?.traceCue) ? candidate : undefined;
  const step = replay?.steps[index], previous = replay?.steps[index - 1];
  const picked = useMemo(() => pickedValues(step, selection), [step, selection]);
  const scalars = picked.filter(([, value]) => !(value && typeof value === 'object' && (value.r || value.f)));
  const visiblePins = useMemo(() => {
    if (selection === null) return pinned;
    const result = new Map(pinned);
    for (const [name, value] of picked) {
      if (value && typeof value === 'object' && value.r) result.set(String(value.r), name);
    }
    return result;
  }, [picked, pinned, selection]);
  const cue = useMemo(() => topic?.events.get(index) ?? (step && previous ? topic?.traceCue?.(step, previous) : undefined), [topic, index, step, previous]);
  const view = useMemo(() => step && topic?.view(step, cue), [step, topic, cue]);
  const nativeArrays = useMemo(() => {
    const rows = new Map<string, ArrayCue>();
    if (!step || !topic || !view?.rows || view.grid || view.heap || view.trie || view.ranges || replay?.source.lessonBits) return rows;
    for (const name of topic.variables) {
      const value = scopeValue(step, name);
      if (!value || typeof value !== 'object' || value.r === undefined) continue;
      const id = String(value.r), heap = step.H[id];
      if (!heap || !['l', 't'].includes(heap.k)) continue;
      const row = view.rows.find(row => row.name === name) ?? view.rows.find(row =>
        row.values.length === heap.v.length && row.values.every((value, i) => Object.is(value, heap.v[i])));
      if (row && row.decimal === undefined && !row.characters &&
          (row.values.every(value => typeof value === 'number' && Number.isFinite(value)) || row.window || row.pointers)) {
        rows.set(id, { ...row, barDomain: view.barDomain });
      }
    }
    return rows;
  }, [replay, step, topic, view]);
  const plainArrays = nativeArrays.size > 0 || topic?.name === 'Sliding window' || topic?.name === 'Merge sort';
  const topicVisible = Boolean(selection === null && view && !plainArrays &&
    (view.grid || view.heap || view.trie || view.ranges || replay?.source.lessonBits || view.rows?.length || view.facts?.length));
  const hideDuplicateTree = topicVisible && Boolean(view?.trie);
  const shownGrid = topicVisible ? view?.grid?.reference : undefined;
  const withSummary = Boolean(showDecision || topicVisible);

  useLayoutEffect(() => {
    const target = host.current!;
    const controller = createStageControls(target, announce, onInteract, setHidden);
    controls.current = controller;
    return () => { controller.destroy(); resetStage(target); };
  }, [onInteract]);

  useLayoutEffect(() => {
    const target = host.current!;
    if (run.current !== replay?.id) {
      resetStage(target);
      setSupportCount(0);
      controls.current?.reset();
      lastViewed.current = undefined;
      lastFocus.current = '';
      lastPins.current = pinned;
      run.current = replay?.id;
    }
    const current = replay?.steps[index];
    if (!visible || !current || !replay) return;
    if (withSummary && summary.parentElement !== target) target.prepend(summary);
    else if (!withSummary) summary.remove();
    const step = { ...current, H: { ...current.H } };
    const { scene, graphVisits, graphComponents, currentNodes } = replay.watch;
    const position = beatPosition(replay.watch.beats, index);
    const queue = scene.queue ? scopeValue(step, scene.queue) : undefined;
    const graphProgress = scene.kind === 'graph' && (scene.queue || graphVisits.length) ? {
      current: current.done ? undefined : currentNodes.get(index),
      queued: queue && typeof queue === 'object' && queue.r ? step.H[queue.r]?.v : undefined,
      visited: scene.queue
        ? replay.watch.beats.slice(0, position + 1).filter(beat => beat.kind === 'dequeue').map(beat => beat.node)
        : graphVisits.filter(visit => visit.index <= index).map(visit => visit.node),
      components: graphComponents.filter(group => group.index <= index).map(group => group.nodes),
    } : undefined;
    const moving = motion && lastViewed.current !== undefined &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const event = replay.watch.beats[position];
    const count = drawStage(target, step, step.F.at(-1), replay.steps[index - 1], lastViewed.current, {
      views: hideDuplicateTree || selection !== null ? { ...renderers, nodes: false, bits: false } : renderers,
      auto: replay.watch.auto, cursor: replay.watch.auto?.cursors.get(index),
      sceneBeat: event?.index === index ? event : undefined,
      focus, speed: moving ? speed : 0, roles: replay.roles, topics: replay.topics, nativeArrays, pinned: visiblePins, selectedOnly: selection !== null,
      relevance: replay.watch.relevance, indexNames: replay.watch.indexNames, scene, graphProgress, withSummary, showSupporting,
      omitNames: showDecision && model ? [model.names.path, ...model.names.input, ...model.names.results] : topicVisible ? topic?.variables : undefined,
      omitReference: shownGrid,
    });
    setSupportCount(count);
    controls.current?.refresh();
    for (const id of pinned.keys()) {
      if (!lastPins.current.has(id)) {
        controls.current?.restore(id, false);
        if (step.H[id]?.k === 'o') controls.current?.restore('nodes', false);
      }
    }
    lastPins.current = pinned;
    lastViewed.current = step;
    if (focus && lastFocus.current !== focus) {
      const card = [...target.querySelectorAll<HTMLElement>('.focused-card, .decision-state [data-focused="true"]')]
        .find(card => !card.closest('[hidden]') && card.style.display !== 'none');
      if (card) target.scrollTop += card.getBoundingClientRect().top - target.getBoundingClientRect().top - 12;
    }
    lastFocus.current = focus;
  }, [plotSize, replay, index, focus, speed, motion, visible, model, showDecision, topic, topicVisible, withSummary, showSupporting, hideDuplicateTree, shownGrid, summary, nativeArrays, pinned, visiblePins, selection]);

  return <>
    <div className="stage-content">
      {(supportCount > 0 || showSupporting || hidden.length > 0) && <div className="stage-tools">
        {(supportCount > 0 || showSupporting) && <button type="button" className="button neutral compact supporting-visuals"
          aria-expanded={showSupporting} aria-controls="stage"
          onClick={() => setSupportingRun(showSupporting ? undefined : replay?.id)}>
          {showSupporting ? 'Hide supporting visuals' : 'Show supporting visuals (' + supportCount + ')'}
        </button>}
        {hidden.length > 0 && <details className="hidden-visualizations">
          <summary>Hidden visualizations ({hidden.length})</summary>
          <div>{hidden.map(([id, label]) => <button key={id} type="button" className="button neutral compact"
            onClick={() => controls.current?.restore(id)}>Show {label}</button>)}</div>
        </details>}
      </div>}
      {selection === null && replay?.watch.auto && <FlowValues replay={replay} index={index} />}
      {step && scalars.length > 0 && <dl className="selected-values">{scalars.map(([name, value]) => <div key={name}><dt>{name}</dt><dd><code>{rp(step.H, value)}</code></dd></div>)}</dl>}
      <div id="stage" className="visual-stage void" data-moving={motion} ref={host} tabIndex={-1} aria-label="Visualizations" hidden={scalars.length > 0 && !visiblePins.size}
        data-selection={selection !== null ? selection.length ? 'waiting' : 'empty' : undefined}
        data-can-advance={replay && index < replay.steps.length - 1 ? '' : undefined} />
      {withSummary && createPortal(<>
        <div className="hd">{model && showDecision ? 'Backtracking state' : topic?.name}</div>
        {model && showDecision && <DecisionState model={model} index={index} decision={model.decisions.get(index)} compact focus={focus} />}
        {view && topicVisible && <TopicPanel view={view} cue={cue} motion={motion} speed={speed} />}
      </>, summary)}
    </div>
    <span className="sr-only" role="status">{notice}</span>
  </>;
});
