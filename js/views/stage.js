import { drawList, drawCard, drawGraph, isNode, graphCard, resetGraph } from './basic.js';
import { isHeap, kind, drawPoints, drawBits, drawNet, drawGrid, drawIv, heapTree } from './structures.js';

const objs = new Map();

export function drawStage(wrap, step, frame, previous, lastViewed, {
  views, roles, topics, auto, cursor, speed, focus, relevance, indexNames, scene, graphProgress, sceneBeat, withSummary, showSupporting, nativeArrays, pinned, selectedOnly, omitNames = /** @type {string[]} */ ([]), omitReference = /** @type {string | number | undefined} */ (undefined),
}) {
  const frames = step.F.length > 1 ? [step.F[0], frame] : [frame];
  const refs = new Map();
  const add = (id, name) => {
    if (!refs.has(id)) refs.set(id, []);
    if (!refs.get(id).includes(name)) refs.get(id).push(name);
  };
  frames.forEach(f => Object.entries(f.v).forEach(([name, value]) => {
    if (auto && !selectedOnly && name === '_' && name !== focus) return;
    if (value?.r && !selectedOnly) add(value.r, name);
    else if (!selectedOnly && typeof value === 'string' && value.length > 1 && value.length <= 80 && name === focus) {
      const id = 's:' + name;
      step.H[id] = { k: 'l', v: [...value] };
      add(id, name);
    }
  }));
  for (const [id, name] of pinned) {
    if (step.H[id] && !refs.has(Number(id))) add(Number(id), name);
  }
  for (const [id, names] of [...refs]) {
    if (step.H[id].k !== 'o') continue;
    for (const [field, value] of step.H[id].v) {
      const child = step.H[value?.r];
      if (!selectedOnly && child && child.k !== 'o' && !child.v.some(item => step.H[(Array.isArray(item) ? item[1] : item)?.r]?.k === 'o')) {
        if (!refs.has(value.r)) add(value.r, names[0] + '.' + field);
      }
    }
  }

  const candidates = [...refs].map(([id, names]) => {
    const heap = step.H[id];
    const heapName = names.find(name => isHeap(name, roles));
    const shapeName = scene.kind === 'graph' && String(id) === scene.id ? 'graph' : heapName || names[0];
    const type = heap.k === 'o' ? 'card' : kind(heap, step, shapeName, roles, topics);
    const heapTreeEnabled = type === 'list' && views.heap && heap.v.length > 0 && Boolean(heapName);
    const linked = heap.k === 'o' && (isNode(heap) || heap.v.some(([, value]) => {
      const child = step.H[value?.r];
      return child?.k === 'o' || child?.v.some(item => step.H[(Array.isArray(item) ? item[1] : item)?.r]?.k === 'o');
    }));
    const score = relevance.get(String(id)) ?? 0;
    const primary = String(id) === scene.id || String(id) === auto?.companion || (scene.kind === 'graph' && names.includes(scene.queue));
    const pinnedHere = pinned.has(String(id));
    const pinnedNode = pinnedHere && heap.k === 'o' && isNode(heap);
    const priority = pinnedHere || names.includes(focus) ? 5 : String(id) === scene.id || nativeArrays.has(String(id)) || (type === 'net' && score && !auto) ? 3 :
      primary ? 2 : score ? 1 + score / (1 + score) : 0;
    return { id, names, heap, type, shapeName, priority, pinnedHere, pinnedNode, visible: (pinnedHere || views[type]) && !(linked && views.nodes && !pinnedHere), heapTreeEnabled };
  }).filter(object => !object.pinnedNode && (object.pinnedHere || (object.id !== omitReference && !object.names.every(name => omitNames.includes(name)) && (object.visible || object.heapTreeEnabled))))
    .sort((a, b) => b.priority - a.priority);
  const relevant = candidates.filter(candidate => candidate.priority > 0);
  const ranked = auto ? candidates : relevant.length || withSummary || relevance.size ? relevant : candidates.slice(0, 1);
  const primaryCount = ranked.filter(candidate => candidate.priority >= 2).length;
  const featuredCount = primaryCount || (withSummary || auto && !relevant.length ? 0 : 1);
  const objects = ranked.slice(0, showSupporting ? Math.max(8, featuredCount) : featuredCount);

  const asInteger = value => Number.isSafeInteger(value) ? BigInt(value) :
    /^-?\d+$/.test(value?.p ?? '') ? BigInt(value.p) : undefined;
  const bitVariables = views.bits ? Object.entries(frame.v).filter(([name, value]) =>
    (!auto || auto.bits.has(name) || name === focus) && /^(?:(?:[a-z]+_)?(?:mask|flags|bits|bitset)|bitmask)$/i.test(name) && asInteger(value) !== undefined).slice(0, 4) : [];
  const ids = new Set([...objects.map(object => object.id), ...bitVariables.map(([name]) => 'bits:' + name)]);
  for (const [id, element] of objs) {
    if (ids.has(id)) continue;
    element.remove();
    objs.delete(id);
  }
  const pointers = Object.entries({ ...step.F[0]?.v, ...frame.v }).filter(([, value]) => Number.isInteger(value));
  const container = id => {
    let element = objs.get(id);
    if (!element) {
      element = document.createElement('div');
      element.className = 'obj';
      element.dataset.vizId = id;
      objs.set(id, element);
      wrap.append(element);
    }
    return element;
  };
  for (const { id, names, heap, type, shapeName, priority, heapTreeEnabled } of objects) {
    const element = container(id);
    // A list can become a matrix (or a card) while it is being built.
    if (element.dataset.shape !== type) {
      element.replaceChildren();
      element._row = element._sig = element._tr = null;
      element.dataset.shape = type;
    }
    element.dataset.vizPriority = priority;
    element.classList.toggle('focused-card', names.includes(focus));
    element.toggleAttribute('data-zoomable', type === 'net');
    const label = names.join(', ');
    if (type === 'grid') drawGrid(element, label, heap, step, previous, frame.v);
    else if (type === 'iv') drawIv(element, label, heap, step, frame.v);
    else if (type === 'net') drawNet(element, label, heap, step, frames, String(id) === scene.id ? graphProgress : undefined, shapeName, String(id) === scene.id ? sceneBeat?.edge : undefined);
    else if (type === 'points') drawPoints(element, label, heap, step);
    else if (type === 'list' && heap.k === 't') drawCard(element, label, step, heap, previous, id);
    else if (type === 'list') {
      const row = nativeArrays.get(String(id));
      const pair = String(id) === scene.id && sceneBeat?.cells?.length === 2 &&
        (sceneBeat.kind === 'swap' || sceneBeat.kind === 'compare') ? sceneBeat.cells : undefined;
      const searchPointers = scene.kind === 'search' ? (String(id) === scene.id
        ? Object.entries(frame.v).filter(([name, value]) => scene.bounds.includes(name) && Number.isInteger(value) && value >= 0)
        : []) : pointers.filter(([name, value]) => indexNames.get(String(id))?.has(name) && value >= -heap.v.length && value < heap.v.length)
          .map(([name, value]) => [name, value < 0 ? value + heap.v.length : value]);
      const pickedPointers = row?.pointers ? row.pointers.map(({ name, index }) => [name, index]) : searchPointers;
      if (cursor?.id === String(id) && cursor.index < heap.v.length && !pickedPointers.some(([name]) => name === cursor.name)) {
        pickedPointers.push([cursor.name, cursor.index]);
      }
      drawList(element, label, heap, pickedPointers, id, step, pair ? { ...row, active: pair, pair } : row, objects.length === 1 && !heapTreeEnabled && !withSummary, speed);
      element._row.hidden = !views.list && !pinned.has(String(id));
      if (heapTreeEnabled) heapTree(element, heap.v, names.some(name => /seg/.test(name)) ? 1 : 0, searchPointers, step.H);
      else element._tr?.remove();
    } else drawCard(element, label, step, heap, heap.k === 's' ? previous : lastViewed, id);
  }
  const previousFrame = previous?.F.at(-1);
  for (const [name, value] of bitVariables) {
    const priorValue = previousFrame?.n === frame.n ? asInteger(previousFrame.v[name]) : undefined;
    const element = container('bits:' + name);
    element.classList.toggle('focused-card', name === focus);
    drawBits(element, name, asInteger(value), priorValue);
  }

  const pinnedNodes = [...pinned].filter(([id]) => step.H[id]?.k === 'o' && isNode(step.H[id]));
  const pinnedFrames = pinnedNodes.map(([id, name]) => ({ v: { [name]: { r: Number(id) } } }));
  if (views.nodes || pinnedNodes.length) drawGraph(wrap, step, views.nodes ? [...frames, ...pinnedFrames] : pinnedFrames, speed);
  else if (graphCard()) graphCard().style.display = 'none';
  const focusedNode = [...refs].find(([, names]) => names.includes(focus));
  const graph = graphCard();
  if (graph) {
    const focused = pinnedNodes.length > 0 || Boolean(focusedNode && step.H[focusedNode[0]]?.k === 'o');
    graph.dataset.vizPriority = focused ? '5' : '3';
    graph.classList.toggle('focused-card', focused);
  }
  const stageIsEmpty = !ids.size && (!graphCard() || graphCard().style.display === 'none');
  wrap.classList.toggle('void', stageIsEmpty);
  return Math.max(0, Math.min(ranked.length, 8) - featuredCount);
}

export function resetStage(wrap) {
  wrap.replaceChildren();
  wrap.classList.add('void');
  objs.clear();
  resetGraph();
}
