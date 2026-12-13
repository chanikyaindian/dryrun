import type { WatchModel } from './watchModel';
import { beatPosition } from './beatPosition';

export type Value = null | string | number | boolean | { r?: string | number; f?: string; p?: string };
export type Frame = { n: string; a: string[]; v: Record<string, Value> };
export type Step = {
  l: number; out: string; F: Frame[]; H: Record<string, { k: string; v: unknown[]; c?: string; label?: string }>; rd?: string[];
  c?: string; rv?: string; done?: boolean; error?: string; handled?: string; cleanup?: boolean;
  tryElse?: boolean; exc?: { name: string; message: string };
  syntax?: { column?: number; endLine?: number; endColumn?: number };
};
type CallEvent = { t: 'c' | 'r'; s: number; lab?: string; rv?: string };
export type Trace = Step[] & { feat?: string[]; evs?: CallEvent[] };
export type DocumentSource = { key: string; code: string; title?: string; description?: string; lesson?: string[];
  lessonGrid?: string; lessonNodeClass?: string; lessonTrie?: boolean; lessonHeap?: string;
  lessonBits?: { names: string[]; width: number };
  lessonSearch?: { name: string; inclusive?: boolean } };
type PatternMatch = { n: string; d: string; x: number; why: string[] };
export type Replay = {
  id: number; source: DocumentSource; steps: Step[];
  matches: PatternMatch[]; roles: Set<string>; topics: Set<string>;
  watch: WatchModel;
};

export type Playback = {
  replay: Replay | null; index: number; playing: boolean; pending: boolean; error: string; motion: boolean;
};
export const initialPlayback: Playback = { replay: null, index: 0, playing: false, pending: false, error: '', motion: false };
type Action = { type: 'run' | 'pause' | 'console-ready' } | { type: 'play' | 'tick'; watch?: boolean; allSteps?: boolean } |
  { type: 'ready'; replay: Replay; watch?: boolean; allSteps?: boolean } | { type: 'error'; error: string } |
  { type: 'beat'; direction: number; allSteps?: boolean } |
  { type: 'seek' | 'step'; index: number };
export function playbackReducer(state: Playback, action: Action): Playback {
  const last = Math.max(0, (state.replay?.steps.length ?? 1) - 1);
  const beats = state.replay?.watch.beats;
  const rawStep = (direction: number) => Math.max(0, Math.min(last, state.index + direction));
  const nextBeat = (direction: number) => {
    if (!beats?.length) return state.index;
    const position = beatPosition(beats, state.index);
    const exact = beats[position]?.index === state.index;
    const target = direction > 0 ? position + 1 : exact ? position - 1 : position;
    return beats[Math.max(0, Math.min(beats.length - 1, target))].index;
  };
  switch (action.type) {
    case 'run': return { ...state, pending: true, playing: false, error: '' };
    case 'console-ready': return initialPlayback;
    case 'ready': return { ...initialPlayback, replay: action.replay, index: action.watch && !action.allSteps ? action.replay.watch.beats[0].index : 0 };
    case 'error': return { ...state, pending: false, playing: false, error: action.error };
    case 'pause': return state.playing ? { ...state, playing: false } : state;
    case 'play': return last > 0 && !state.pending
      ? { ...state, playing: !state.playing, motion: false,
        index: state.index === last && !state.playing ? (action.watch && !action.allSteps ? beats?.[0]?.index ?? 0 : 0) : state.index }
      : state;
    case 'tick': {
      if (!state.playing) return state;
      const index = action.watch && !action.allSteps ? nextBeat(1) : rawStep(1);
      return { ...state, index, playing: index < last && index !== state.index, motion: index > state.index };
    }
    case 'beat': {
      const index = action.allSteps ? rawStep(action.direction) : nextBeat(action.direction);
      return { ...state, index, playing: false, motion: index > state.index };
    }
    case 'seek':
    case 'step': {
      const index = Math.max(0, Math.min(last, action.type === 'step' ? state.index + action.index : action.index));
      return { ...state, index, playing: false, motion: action.type === 'step' && index > state.index };
    }
  }
}

// A snapshot contains the effects of the preceding instruction. At the
// beginning and at an exception the snapshot itself identifies the line.
export function currentLine(step?: Step, previous?: Step) {
  if (!step) return;
  return step.error || step.exc ? step.l : previous?.l || step.l;
}

export type Theme = 'light' | 'dark' | 'pure-dark';
export type Preferences = {
  speed: number; explicitStack?: boolean; watchVariables?: boolean; theme: Theme;
  watchSteps?: boolean; inspectFullscreenVariables?: boolean;
};
export function readStored<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null') ?? fallback; }
  catch { return fallback; }
}
export function saveStored<T>(key: string, value: T) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private browsing or storage quota */ }
}
// Milliseconds per step, from half speed to three times the normal pace.
export const playbackSpeeds = [1120, 747, 560, 373, 280, 187] as const;
export const preferencesKey = 'dryrun.workspace.v1';
export function loadPreferences(): Preferences {
  const saved = readStored<Partial<Preferences> & { watchFullscreenVariables?: boolean; dark?: boolean }>(preferencesKey, {});
  const speed = saved.speed === 1000 ? 1120 : saved.speed === 240 ? 280 : saved.speed;
  return {
    explicitStack: saved.explicitStack === true,
    watchVariables: saved.watchVariables === true || saved.watchFullscreenVariables === true,
    theme: saved.theme === 'pure-dark' || saved.theme === 'light' ? saved.theme
      : saved.theme === 'dark' || saved.dark !== false ? 'dark' : 'light',
    watchSteps: typeof saved.watchSteps === 'boolean' ? saved.watchSteps : undefined,
    inspectFullscreenVariables: saved.inspectFullscreenVariables === true,
    speed: playbackSpeeds.find(ms => ms === speed) ?? 560,
  };
}
