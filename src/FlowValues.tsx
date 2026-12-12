import { useLayoutEffect, useRef } from 'react';
import { automaticFacts } from './autoVisuals';
import { rp } from '../js/views/basic.js';
import { scopeValue } from './watchModel';
import type { Replay } from './workspace';

export function FlowValues({ replay, index }: { replay: Replay; index: number }) {
  const strip = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const row = strip.current;
    const cell = row?.querySelector<HTMLElement>('[data-current="true"]');
    if (!row || !cell) return;
    const offset = cell.getBoundingClientRect().left - row.getBoundingClientRect().left;
    if (offset < 0 || offset + cell.offsetWidth > row.clientWidth) {
      row.scrollLeft += offset - (row.clientWidth - cell.offsetWidth) / 2;
    }
  }, [replay, index]);
  const { auto, scene, indexNames } = replay.watch;
  if (!auto || (!scene.fallback && scene.kind !== 'value')) return null;
  const step = replay.steps[index], previous = replay.steps[index - 1];
  const frame = step.F.at(-1)!, before = previous?.F.at(-1);
  const sameFrame = before?.n === frame.n && step.F.length === previous.F.length;
  const cursor = auto.cursors.get(index);
  const structure = Boolean(scene.id && step.H[scene.id] || auto.companion && step.H[auto.companion]);
  const strings = [...auto.text].filter(name => {
    const value = scopeValue(step, name);
    return typeof value === 'string' && value.length > 0 && value.length <= 160;
  });
  const text = strings.find(name => cursor?.id === 's:' + name || step.rd?.some(address => address.startsWith('s:' + name + ':')))
    ?? (!structure ? strings[0] : undefined);
  const letters = text ? Array.from(String(scopeValue(step, text))) : [];
  const facts = automaticFacts(auto, step, structure, indexNames.get(scene.id ?? ''))
    .filter(({ name }) => name !== text && name !== cursor?.name);
  if (!facts.length && !letters.length && !(step.out && !structure)) return null;
  return <div className="flow-values">
    {text && <div ref={strip} className="flow-text" role="group" aria-label={text + ' characters'}>
      <code>{text}</code>
      {letters.map((letter, i) => <span key={i} data-current={cursor?.id === 's:' + text && cursor.index === i ||
        step.rd?.includes('s:' + text + ':' + i)}><code>{letter === ' ' ? '␣' : letter}</code><small>{i}</small></span>)}
    </div>}
    {facts.length > 0 && <dl aria-label="Key values">{facts.map(({ name }) => {
      const value = rp(step.H, frame.v[name]);
      const prior = sameFrame && Object.hasOwn(before.v, name) ? rp(previous.H, before.v[name]) : undefined;
      const changed = prior !== undefined && value !== prior;
      return <div key={name} data-changed={changed}>
        <dt><code>{name}</code></dt>
        <dd>{changed && <><s>{prior}</s><span aria-label="became">→</span></>}<code>{value}</code></dd>
      </div>;
    })}</dl>}
    {!structure && step.out && <div className="flow-output"><span>Output</span><pre>{step.out}</pre></div>}
  </div>;
}
