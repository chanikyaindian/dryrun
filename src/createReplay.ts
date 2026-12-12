import { detect } from '../js/detect/detector.js';
import { makeWatch } from './watchModel';
import type { DocumentSource, Replay, Trace } from './workspace';

export function createReplay(id: number, source: DocumentSource, steps: Trace): Replay {
  const matches = steps[0]?.syntax ? [] : detect(source.code, steps, steps.feat ?? null) as Replay['matches'];
  const watch = makeWatch(source, steps, steps.evs ?? []);
  return {
    id, source, steps, matches,
    roles: new Set(steps.feat ?? []), topics: new Set(matches.map(match => match.n)),
    watch,
  };
}
