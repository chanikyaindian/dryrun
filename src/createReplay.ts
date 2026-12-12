import { detect } from '../js/detect/detector.js';
import { makeWatch } from './watchModel';
import type { DocumentSource, Replay, Trace } from './workspace';

export function createReplay(id: number, source: DocumentSource, steps: Trace): Replay {
  const signals = steps.feat?.filter(signal => !/^@(use|result|loop|bit|from|index):/.test(signal));
  const matches = steps[0]?.syntax ? [] : detect(source.code, steps, signals ?? null) as Replay['matches'];
  const watch = makeWatch(source, steps, steps.evs ?? []);
  return {
    id, source, steps, matches,
    roles: new Set(signals ?? []), topics: new Set(matches.map(match => match.n)),
    watch,
  };
}
