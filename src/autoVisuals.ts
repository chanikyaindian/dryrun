import type { Step, Trace, Value } from './workspace';

type Cursor = { id: string; name: string; index: number; entered: boolean };
type Loop = { source: string; target: string; body: number; end: number; position: string };
type Fact = { name: string; uses: number; changes: number; result: boolean };

export type AutoVisuals = {
  used: Set<string>;
  results: Set<string>;
  iterated: Set<string>;
  cursors: Map<number, Cursor>;
  text: Set<string>;
  scalars: Map<string, Fact[]>;
  nested: Set<string>;
  companion?: string;
  start?: number;
  bits: Set<string>;
  inputs: Map<string, string>;
  indices: Map<string, Set<string>>;
};

const scalar = (value: Value | undefined) => value !== undefined &&
  (value === null || typeof value !== 'object' || value.p !== undefined);
const score = (fact: Fact) => Number(fact.result) * 16 + Math.min(6, fact.changes) * 2 + Math.min(5, fact.uses);
const scope = (step: Step, key: string) => {
  const frame = step.F.at(-1)!;
  return Object.hasOwn(frame.v, key) ? frame : step.F[0];
};

// Names in the AST are hints. Only apply a hint to a live binding on a line
// reached by this run. Collection identity follows aliases through calls.
export function analyzeFlow(steps: Trace): AutoVisuals {
  const used = new Set<string>(), results = new Set<string>(), iterated = new Set<string>();
  const text = new Set<string>(), nested = new Set<string>();
  const cursors = new Map<number, Cursor>();
  const uses = new Map<number, { name: string; result: boolean }[]>();
  const loops = new Map<number, Loop>();
  const bits = new Set<string>(), bitLines = new Map<number, string[]>();
  const inputs = new Map<string, string>(), indices = new Map<string, Set<string>>();
  const links = new Map<number, { type: string; name: string; target: string }[]>();
  for (const hint of steps.feat ?? []) {
    const [type, line, name, target, body, end, position] = hint.split(':');
    if (!name || !Number.isInteger(+line)) continue;
    if (type === '@loop' && target && +body > +line && +end >= +body) {
      loops.set(+line, { source: name, target, body: +body, end: +end, position });
    } else if (type === '@from' || type === '@index') {
      const entries = links.get(+line) ?? [];
      entries.push({ type, name, target });
      links.set(+line, entries);
    } else if (type === '@bit') {
      const names = bitLines.get(+line) ?? [];
      names.push(name);
      bitLines.set(+line, names);
    } else if (type === '@use' || type === '@result') {
      const entries = uses.get(+line) ?? [];
      entries.push({ name, result: type === '@result' });
      uses.set(+line, entries);
    }
  }
  const byScope = new Map<string, Map<string, Fact>>();
  const active = new Map<number, Map<Loop, Cursor | null>>();
  const frames: Step[] = [];
  for (let i = 0; i < steps.length; i++) {
    const step = steps[i], prior = steps[i - 1], frame = step.F.at(-1)!;
    const depth = step.F.length;
    const sameFrame = prior?.F.length === depth && prior.F.at(-1)?.n === frame.n;
    // A comprehension or function can add frames between reading the input
    // and binding the new collection. Compare snapshots of the same caller.
    const caller = frames[depth - 1];
    frames.length = depth;
    frames[depth - 1] = step;
    if (caller) for (const { type, name, target } of links.get(caller.l) ?? []) {
      const from = scope(caller, name).v[name];
      if (!from || typeof from !== 'object' || !from.r) continue;
      const id = String(from.r);
      if (type === '@index') {
        if (!Number.isInteger(scope(caller, target).v[target])) continue;
        const names = indices.get(id) ?? new Set<string>();
        names.add(target);
        indices.set(id, names);
      } else {
        const to = frame.v[target];
        if (to && typeof to === 'object' && to.r && to.r !== from.r && !caller.H[String(to.r)]) {
          inputs.set(String(to.r), id);
        }
      }
    }
    const facts = byScope.get(frame.n) ?? new Map<string, Fact>();
    byScope.set(frame.n, facts);
    for (const [name, value] of Object.entries(frame.v)) {
      if (name === '_' || name.startsWith('.') || name.startsWith('__') || !scalar(value)) continue;
      const fact = facts.get(name) ?? { name, uses: 0, changes: 0, result: false };
      if (sameFrame && Object.hasOwn(prior.F.at(-1)!.v, name) && !Object.is(prior.F.at(-1)!.v[name], value)) fact.changes++;
      facts.set(name, fact);
    }
    for (const name of bitLines.get(step.l) ?? []) bits.add(name);
    for (const { name, result } of uses.get(step.l) ?? []) {
      const owner = scope(step, name), value = owner.v[name];
      if (value && typeof value === 'object' && value.r) {
        used.add(String(value.r));
        if (result) results.add(String(value.r));
      } else {
        const fact = byScope.get(owner.n)?.get(name);
        if (fact) { fact.uses++; fact.result ||= result; }
      }
    }
    for (const address of step.rd ?? []) if (address.startsWith('s:')) text.add(address.split(':')[1]);
    for (const item of Object.values(step.H)) {
      if (item.k !== 'l' && item.k !== 't') continue;
      for (const entry of item.v as Value[]) {
        if (entry && typeof entry === 'object' && entry.r) nested.add(String(entry.r));
      }
    }

    // Track the ordinal, never indexOf(value). Equal elements can be visited
    // at different positions. Stop showing a cursor if the trace disagrees.
    if (prior && depth < prior.F.length) active.delete(prior.F.length);
    const running = active.get(depth) ?? new Map<Loop, Cursor | null>();
    for (const current of running.keys()) {
      if (step.done || step.error || step.exc || step.l > current.end ||
          (step.l < current.body && loops.get(step.l) !== current)) running.delete(current);
    }
    const loop = sameFrame && loops.get(prior.l);
    if (loop && step.l === loop.body && !step.error && !step.exc) {
      const source = scope(prior, loop.source).v[loop.source];
      const id = typeof source === 'string' ? 's:' + loop.source :
        source && typeof source === 'object' && source.r ? String(source.r) : '';
      const item = prior.H[id];
      const values = typeof source === 'string' && source.length <= 160 ? Array.from(source) :
        item && (item.k === 'l' || item.k === 't') ? item.v : [];
      const last = running.get(loop);
      const index = last === undefined ? 0 : last?.id === id ? last.index + 1 : -1;
      const name = loop.position || loop.target;
      const value = frame.v[loop.target];
      active.set(depth, running);
      if (index >= 0 && index < values.length && scalar(value) && Object.is(values[index], value) &&
          (!loop.position || frame.v[loop.position] === index)) {
        if (typeof source === 'string') text.add(loop.source);
        iterated.add(id);
        const cursor = { id, index, name, entered: true };
        running.set(loop, cursor);
        cursors.set(i, cursor);
      } else running.set(loop, null);
    } else if (running.size) {
      const current = [...running.values()].at(-1);
      if (current) cursors.set(i, { ...current, entered: false });
    }
  }
  const scalars = new Map<string, Fact[]>();
  for (const [name, facts] of byScope) scalars.set(name, [...facts.values()].sort((a, b) => score(b) - score(a)));
  return { used, results, iterated, cursors, text, scalars, nested, bits, inputs, indices };
}

export function automaticFacts(flow: AutoVisuals, step: Step, withStructure: boolean, indices?: Set<string>) {
  const frame = step.F.at(-1)!;
  const facts = flow.scalars.get(frame.n) ?? [];
  const available = facts.filter(fact =>
    Object.hasOwn(frame.v, fact.name) && scalar(frame.v[fact.name]) && !indices?.has(fact.name));
  const relevant = available.filter(fact => fact.result || fact.changes || (!withStructure && fact.uses));
  return (withStructure || facts.some(fact => fact.result || fact.changes || fact.uses) ? relevant : available).slice(0, withStructure ? 3 : 4);
}
