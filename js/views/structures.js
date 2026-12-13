import { eh } from '../core.js';
import { rep } from '../engine/js-engine.js';
import { rp, structureTitle } from './basic.js';
import { displayEdges, graphLayout } from './graph-layout.js';

let graphMarker = 0;

// Match whole identifier segments. "depth", "pairs", "st" and "ledger"
// alone do not establish an adjacency list, edge list or heap.
const GRAPH_NAME = /(?:^|_)(?:graph|adj|adjacency|neighbou?rs?|edges?|routes?|roads?|flights?|connections?|friends?|prereqs?|dependencies|deps)(?:_|$)|^(?:adjList|edgeList|adjacencyList|adjacencyMatrix)$/i;
const EDGE_NAME = /(?:^|_)(?:edges?|roads?|flights?|connections?|prereqs?)(?:_|$)|^edgeList$/i;
const PARENT_NAME = /^(?:parents?|uf|dsu|par)$/i;
const HEAP_NAME = /^(?:(?:min|max)?_?heap|pq|priority_?queue|seg(?:ment)?_?tree)$/i;
const isHeap = (name, roles) => HEAP_NAME.test(name) || roles.has('@heapvar:' + name);
const plain = value => value === null || typeof value !== 'object';
const series = (heap, value) => {
  const item = heap[value?.r];
  return item && 'lts'.includes(item.k) ? item.v : null;
};

function netOf(item, step, name) {
  const heap = step.H;
  const edges = [], nodes = new Set();
  const isId = value => plain(value) && value !== undefined;
  const addEdge = (from, to, weight = '') => {
    nodes.add(from);
    nodes.add(to);
    edges.push([from, to, weight]);
  };
  function neighbors(value) {
    const nested = heap[value?.r];
    if (nested?.k === 'd') {
      return nested.v.every(([key, weight]) => isId(key) && typeof weight === 'number')
        ? nested.v : null;
    }
    const values = series(heap, value);
    if (!values) return null;
    const entries = [];
    for (const entry of values) {
      const pair = series(heap, entry);
      if (isId(entry)) entries.push([entry, '']);
      else if (pair?.length === 2 && isId(pair[0]) && typeof pair[1] === 'number') entries.push(pair);
      else return null;
    }
    return entries;
  }

  if (item.k === 'd') {
    if (item.v.length < 2 && !GRAPH_NAME.test(name)) return null;
    const keys = new Set(item.v.map(([key]) => key));
    for (const [from, value] of item.v) {
      const entries = neighbors(value);
      if (!isId(from) || !entries || (!GRAPH_NAME.test(name) && entries.some(([to]) => !keys.has(to)))) return null;
      nodes.add(from);
      entries.forEach(([to, weight]) => addEdge(from, to, weight));
    }
  } else if ('lt'.includes(item.k)) {
    const size = item.v.length;
    if (PARENT_NAME.test(name) && item.v.every(value => Number.isInteger(value) && value >= 0 && value < size)) {
      item.v.forEach((value, index) => {
        nodes.add(index);
        if (value !== index) addEdge(index, value);
      });
    } else if (/^(adjacency|graph|adj)_?matrix$/i.test(name)) {
      const rows = item.v.map(value => series(heap, value));
      if (!size || !rows.every(row => row?.length === size && row.every(value => typeof value === 'number' || typeof value === 'boolean'))) return null;
      rows.forEach((row, from) => {
        nodes.add(from);
        row.forEach((weight, to) => {
          if (weight && Number.isFinite(Number(weight))) addEdge(from, to, weight === true || weight === 1 ? '' : weight);
        });
      });
    } else if (EDGE_NAME.test(name)) {
      const rows = item.v.map(value => series(heap, value));
      if (!rows.every(row => row?.length >= 2 && row.length <= 3 && isId(row[0]) && isId(row[1]) && (row.length === 2 || typeof row[2] === 'number'))) return null;
      rows.forEach(row => addEdge(...row));
    } else if (GRAPH_NAME.test(name) && size) {
      for (const [from, row] of item.v.entries()) {
        const entries = neighbors(row);
        if (!entries) return null;
        nodes.add(from);
        entries.forEach(([to, weight]) => addEdge(from, to, weight));
      }
    } else return null;
  } else return null;

  if (!nodes.size || (!edges.length && !GRAPH_NAME.test(name) && !PARENT_NAME.test(name))) return null;
  if (nodes.size > 100 || edges.length > 300) return null;
  return {
    N: [...nodes],
    E: edges,
    dir: edges.some(([from, to, weight]) => !edges.some(([u, v, w]) => u === to && v === from && w === weight)),
  };
}

function kind(item, step, name, roles, topics) {
  if (netOf(item, step, name)) return 'net';
  if (!'lt'.includes(item.k)) return 'card';
  if (isHeap(name, roles)) return 'list';
  const rows = item.v.map(value => series(step.H, value));
  if (rows.length && rows.every(row => row && row.every(value => plain(value) || value?.p !== undefined))) {
    if (/^(points?|vertices|polygon|hull|coords|coordinates)$/i.test(name) &&
      rows.every(row => row.length === 2 && row.every(value => Number.isFinite(value) && Math.abs(value) < 1e100))) return 'points';
    const intervalName = /(?:^|_)(?:intervals?|meetings?|slots?|ranges?|merged|schedule|jobs?|tasks?|events?)(?:_|$)/i.test(name);
    if (rows.every(row => row.length === 2 && row.every(Number.isFinite) && row[0] <= row[1]) &&
      intervalName) return 'iv';
    if (rows[0].length && rows.every(row => row.length === rows[0].length)) return 'grid';
  }
  return item.v.every(value => plain(value) || value?.p !== undefined) ? 'list' : 'card';
}

/** @param {number[][]} points */
function pointLayout(points) {
  const x = points.map(point => point[0]), y = points.map(point => point[1]);
  const left = Math.min(0, ...x), right = Math.max(0, ...x);
  const bottom = Math.min(0, ...y), top = Math.max(0, ...y);
  const scale = Math.min(256 / (right - left || 1), 156 / (top - bottom || 1));
  const sx = value => 150 + (value - (left + right) / 2) * scale;
  const sy = value => 100 - (value - (top + bottom) / 2) * scale;
  return { axisX: sx(0), axisY: sy(0), points: points.map(([x, y]) => ({ x, y, cx: sx(x), cy: sy(y) })) };
}

function drawPoints(element, name, item, step) {
  const { axisX, axisY, points } = pointLayout(item.v.map(value => step.H[value.r].v));
  element._row = element._sig = null;
  element.innerHTML = '<div class="hd">' + eh(name) + '<span class="structure-meta"> · ' + points.length + ' points</span></div>' +
    '<svg class="points" viewBox="0 0 300 200" aria-label="Coordinate plot">' +
    '<path class="eg" pathLength="1" d="M8 ' + axisY + 'H292 M' + axisX + ' 8V192"/>' +
    points.map(({ x, y, cx, cy }) => '<circle cx="' + cx + '" cy="' + cy + '" r="5"><title>(' +
      x + ', ' + y + ')</title></circle>').join('') + '</svg>';
}

function drawBits(element, name, value, previous) {
  const width = Math.max(8, Math.ceil(((value < 0n ? ~value : value).toString(2).length + Number(value < 0n)) / 8) * 8);
  const shown = Math.min(width, 64);
  const bits = BigInt.asUintN(shown, value).toString(2).padStart(shown, '0');
  const before = previous === undefined ? bits : BigInt.asUintN(shown, previous).toString(2).padStart(shown, '0');
  element.innerHTML = '<div class="hd">' + eh(name) + ' = ' + value + (value < 0n ? ' (two’s complement)' : '') +
    (width > shown ? ', lowest ' + shown + ' bits' : '') + '</div><div class="bits">' +
    [...bits].map((bit, index) => '<span class="' + (before[index] !== bit ? 'chg' : '') +
      '" title="Bit ' + (shown - index - 1) + '">' + bit + '</span>').join('') + '</div>';
}
function drawNet(element, name, heap, step, frames, progress, shapeName = name, edge = undefined) {
  const network = netOf(heap, step, shapeName);
  const { N: nodes, E: edges, dir: directed } = network;
  const width = Math.min(640, Math.max(330, nodes.length * 64));
  const height = Math.round(width * .62);
  const signature = JSON.stringify([name, nodes, edges]);
  element._row = null;
  if (element._sig !== signature) {
    element._sig = signature;
    const layout = graphLayout(network, width, height);
    const radius = Math.min(20, layout.radius, 350 / nodes.length);
    const marker = 'graph-arrow-' + ++graphMarker;
    const arrow = directed ? ` marker-end="url(#${marker})"` : '';
    element._edges = displayEdges(network);
    const edgeMarkup = element._edges.map(([from, to, weight]) => {
      const [x1, y1] = layout.positions.get(from), [x2, y2] = layout.positions.get(to);
      if (from === to) {
        const dx = radius * .65, dy = radius * 2.8;
        return `<path class="eg" pathLength="1" d="M${x1-dx},${y1-radius*.75}q${-radius} ${-dy} ${dx} ${-dy}t${dx} ${dy}"${arrow}/>`;
      }
      const dx = x2 - x1, dy = y2 - y1, length = Math.hypot(dx, dy) || 1;
      const ux = dx / length, uy = dy / length, end = radius + (directed ? 4 : 0);
      const line = `<line class="eg" pathLength="1" x1="${x1+ux*radius}" y1="${y1+uy*radius}" x2="${x2-ux*end}" y2="${y2-uy*end}"${arrow}/>`;
      return weight === '' ? line : line + `<text class="ew" x="${(x1+x2)/2+5}" y="${(y1+y2)/2-3}">${eh(weight)}</text>`;
    }).join('');
    const nodeMarkup = nodes.map(node => `<g class="gn" transform="translate(${layout.positions.get(node)})">
      <title>${eh(node)}</title><circle r="${radius}"/><circle class="node-halo" r="${radius + 4}"/>
      <text dy=".35em" style="font-size:${Math.min(13, radius * .8)}px">${eh(String(node).slice(0, 8))}</text>
      <text class="dd" y="${radius + 13}"></text></g>`).join('');
    const countLabel = nodes.length + (nodes.length === 1 ? ' node' : ' nodes');
    element.innerHTML = `<div class="hd">${eh(name)}<span class="structure-meta"> · ${countLabel}</span></div>
      <svg width="${width}" height="${height}" role="img" aria-label="Graph with ${countLabel}" style="color:var(--mu)">
      <defs><marker id="${marker}" viewBox="0 0 8 8" refX="7" refY="4" markerUnits="userSpaceOnUse" markerWidth="7" markerHeight="7" orient="auto">
      <path d="M0 0L8 4L0 8z" fill="currentColor"/></marker></defs>${edgeMarkup}${nodeMarkup}</svg>
      <div class="graph-inspect-progress" hidden></div>`;
  }
  element.querySelectorAll('.eg').forEach((line, i) => {
    const [from, to] = element._edges[i];
    const reverse = !directed && edge?.[0] === to && edge?.[1] === from;
    const current = reverse || (edge?.[0] === from && edge?.[1] === to);
    line.classList.toggle('traversing', current);
    line.toggleAttribute('data-reverse', reverse);
  });
  const visited = new Set(progress?.visited), queued = new Set(progress?.queued), distances = new Map();
  const active = new Set(), neighbors = new Set();
  if (progress?.current !== undefined) active.add(progress.current);
  for (const frame of frames) {
    for (const [variable, value] of Object.entries(frame.v)) {
      if (value?.r) {
        const collection = step.H[value.r];
        if (!collection) continue;
        if (!progress && /visit|seen|done|explored|processed|order|result|^res$|^vis$/.test(variable)) {
          if (collection.k === 'd') {
            for (const [node] of collection.v) visited.add(node);
          } else if (collection.v.every(entry => typeof entry === 'boolean')) {
            collection.v.forEach((entry, i) => { if (entry) visited.add(i); });
          } else {
            for (const node of collection.v) if (plain(node)) visited.add(node);
          }
        } else if (/dist|cost|level|depth/.test(variable)) {
          if (collection.k === 'd') {
            for (const [node, distance] of collection.v) if (plain(distance)) distances.set(node, distance);
          } else if (collection.k === 'l') {
            collection.v.forEach((distance, i) => { if (plain(distance)) distances.set(i, distance); });
          }
        }
      } else if (!progress) {
        if (/^(node|u|cur|curr|current|start|src|source|vertex)$/.test(variable)) active.add(value);
        if (/^(nb|v|neighbor|neighbour|nxt|child|nei)$/.test(variable)) neighbors.add(value);
      }
    }
  }
  element.querySelectorAll('.gn').forEach((group, i) => {
    const node = nodes[i];
    group.classList.toggle('vis', visited.has(node));
    group.classList.toggle('cu', active.has(node));
    group.classList.toggle('nb', (queued.has(node) || neighbors.has(node)) && !active.has(node));
    const state = active.has(node) ? 'current' : queued.has(node) ? 'queued' : visited.has(node) ? 'visited' : '';
    group.querySelector('title').textContent = String(node) + (state ? ', ' + state : '');
    group.querySelector('.dd').textContent = distances.has(node) ? rp(step.H, distances.get(node)) : '';
  });
  const status = element.querySelector('.graph-inspect-progress');
  status.hidden = !progress;
  if (progress) {
    const visitedCount = nodes.filter(node => visited.has(node)).length;
    const groups = progress.components.map(group => '[' + group.join(', ') + ']').join(' · ');
    status.textContent = visitedCount + ' of ' + nodes.length + ' visited' + (groups ? ' · Components ' + groups : '');
  }
}
function drawGrid(el, name, item, step, previous, pointers) {
  el._row = null;
  const rows = item.v.map(x => step.H[x.r]);
  const width = rows[0].v.length;
  const signature = 'grid:' + rows.length + ':' + width;
  if (el._sig !== signature) {
    el._sig = signature;
    const title = document.createElement('div');
    title.className = 'hd';
    const grid = document.createElement('div');
    grid.className = 'gr';
    grid.style.gridTemplateColumns = 'auto repeat(' + width + ', minmax(32px, 48px))';
    const add = (cls, label) => {
      const cell = document.createElement('div');
      cell.className = cls;
      cell.textContent = label;
      grid.append(cell);
      return cell;
    };
    add('axis', '');
    for (let col = 0; col < width; col++) add('axis', String(col));
    el._cells = rows.map((row, i) => {
      add('axis', String(i));
      return row.v.map(() => add('g', ''));
    });
    el.replaceChildren(title, grid);
  }
  structureTitle(el.firstChild, name, rows.length + ' by ' + width);
  const r = pointers.r ?? pointers.i ?? pointers.row;
  const c = pointers.c ?? pointers.j ?? pointers.col;
  const reads = new Set(step.rd);
  rows.forEach((row, i) => {
    const id = item.v[i].r;
    const before = previous?.H[id]?.v;
    row.v.forEach((value, j) => {
      const cell = el._cells[i][j];
      const text = String(value?.p ?? rep(value));
      if (cell.textContent !== text) cell.textContent = text;
      cell.classList.toggle('cu', i === r && j === c);
      cell.classList.toggle('chg', Boolean(before && before[j] !== value));
      cell.classList.toggle('rd', reads.has(id + ':' + j));
    });
  });
}
function drawIv(el,nm,h,s,pt){el._row=null;el._sig=null;const rows=h.v.map(x=>s.H[x.r].v),mn=Math.min(...rows.map(r=>r[0])),mx=Math.max(...rows.map(r=>r[1])),sp=(mx-mn)||1;
  el.innerHTML=`<div class="hd">${eh(nm)}<span class="structure-meta"> · ${rows.length} intervals</span></div><div class="iv" style="height:${rows.length*26+22}px">`+rows.map((r,i)=>`<div class="ib${i===pt.i?' on':''}" style="left:${(r[0]-mn)/sp*90}%;width:${Math.max(6,(r[1]-r[0])/sp*90)}%;top:${i*26}px">[${r[0]}, ${r[1]}]</div>`).join('')+`<div class="ia" style="top:${rows.length*26+4}px"><span>${mn}</span><span>${mx}</span></div></div>`;}
function heapTree(el,a,b,ptrs,H){const n=a.length;if(n<=b)return;if(!el._tr||!el.contains(el._tr)){el._tr=document.createElement('div');el._tr.className='ht';el.insertBefore(el._tr,el.children[1]);}
  const rows=[];for(let i=b?1:0;i<n;i++){const L=Math.floor(Math.log2(b?i:i+1)),f=b?1<<L:(1<<L)-1;rows.push({i,L,x:(i-f+.5)/(1<<L)*100,v:a[i]});}
  el._tr.style.minWidth = Math.max(240, 2 ** rows.at(-1).L * 46) + "px";
  const old=el._ha||a,pi=new Set(ptrs.map(p=>p[1])),lv=rows[rows.length-1].L+1;el._tr.style.height=lv*46+8+'px';
  el._tr.innerHTML='<svg>'+rows.filter(r=>r.i>(b?1:0)).map(r=>{const p=rows[b ? (r.i >> 1) - 1 : (r.i - 1) >> 1];return`<line x1="${p.x}%" y1="${p.L*46+28}" x2="${r.x}%" y2="${r.L*46}"/>`;}).join('')+'</svg>'+
  rows.map(r=>`<div class="hn${old[r.i]!==r.v?' chg':''}${pi.has(r.i)?' on':''}" style="left:${r.x}%;top:${r.L*46}px">${eh(r.v && typeof r.v === 'object' ? rp(H,r.v) : rep(r.v))}</div>`).join('');el._ha=a.slice();}
/* Index the calls once. Inspect uses an overview and Watch uses a focused branch. */
function buildCallForest(events) {
  const nodes = [], stack = [];
  for (const event of events) {
    if (event.t === 'c') {
      const parent = stack.at(-1);
      const node = { id: nodes.length, k: [], born: event.s, end: Infinity, d: stack.length, lab: event.lab, p: parent, rv: undefined };
      if (parent !== undefined) nodes[parent].k.push(node.id);
      stack.push(node.id);
      nodes.push(node);
    } else {
      const id = stack.pop();
      if (id !== undefined) {
        nodes[id].end = event.s;
        nodes[id].rv = event.rv;
      }
    }
  }
  return nodes;
}
export { isHeap, netOf, kind, pointLayout, drawPoints, drawBits, drawNet, drawGrid, drawIv, heapTree, buildCallForest };
