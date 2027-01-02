import { applyTheme, ThemeButton } from './ThemeButton';
import { startAnalytics, trackPage, trackAction } from './analytics';
import { Component, type ReactNode, type ComponentType, lazy, Suspense, useCallback, useEffect, useMemo, useReducer, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { StudyPage, StudyNote } from './Study';
import { Landing } from './Landing';
import { roadmap, visualizer, compiler, compilerHeading, follow, interview, origin, pages, parseRoute, routeFor, pageSchema, type Mode } from './pages';
import { createRoot } from 'react-dom/client';
import { Group, Panel, Separator, type Layout } from 'react-resizable-panels';
import { FileOutput, MessageCircleQuestion, Activity, BookOpen, GraduationCap, CircleAlert, CodeXml, ListTree, Maximize, Minimize, Variable, X } from 'lucide-react';
import { Engine } from '../js/engine/engine.js';
import { pressure } from '../js/engine/pressure.js';
import { canPreload, scheduleCompiler } from '../js/engine/preload.js';
import { SAMPLES } from '../js/samples.js';
import { narrateStep } from './stepNarration';
import { Inspector, frameVariables, ValueChange, type InspectionTab } from './Inspector';
import { VariableSnapshot } from './VariableSnapshot';
import { demoCode } from './SortPreview';
import { Shortcuts } from './Shortcuts';
import { Timeline } from './Timeline';
import { Library, exampleNames, type ExampleName } from './Library';
import { WriteConsole, WriteToolbar, type RunDestination } from './WriteGuide';
import { CallTreePanel, PlaybackTabs, type PlaybackView } from './PlaybackViews';
import type { VisualSelection } from './VisualPicker';
import { decisionLocation } from './backtracking';
import { currentLine, initialPlayback, loadPreferences, playbackSpeeds, playbackReducer, preferencesKey, readStored, saveStored, type DocumentSource, type Trace, type Step } from './workspace';
import '../css/renderers.css';
import '../css/app.css';
import '../css/watch.css';
import '../css/journeys.css';
import '../css/dark.css';
import '../css/library.css';
import '../css/studio.css';
import '../css/study.css';
import '../css/landing.css';
import '../css/structures.css';
import '../css/playback.css';
import '../css/learning.css';
import '../css/course.css';
import '@fontsource-variable/space-grotesk';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/600.css';

const draftKey = 'dryrun.draft.v1';
// Keep the existing storage key so saved interview edits still load.
const catalogDraftKey = 'dryrun.interview-drafts.v1';
// A resolved dynamic import still suspends on its first React.lazy mount.
// Pin the renderer for each mount so background completion can't reset state.
function preloadable<P extends object>(load: () => Promise<{ default: ComponentType<P> }>) {
  let ready: ComponentType<P> | undefined;
  let pending: ReturnType<typeof load> | undefined;
  const preload = () => pending ??= load().then(module => {
    ready = module.default;
    return module;
  }).catch(error => {
    pending = undefined;
    throw error;
  });
  const Lazy = lazy(preload);
  function View(props: P) {
    const [Renderer] = useState<ComponentType<P>>(() => ready ?? Lazy);
    return <Renderer {...props} />;
  }
  return Object.assign(View, { preload });
}
const Stage = preloadable(async () => ({ default: (await import('./Stage')).Stage }));
const Watch = preloadable(async () => ({ default: (await import('./Watch')).Watch }));
const PythonEditor = preloadable(async () => ({ default: (await import('./PythonEditor')).PythonEditor }));
let interviewModule: typeof import('./InterviewCatalog') | undefined;
function loadInterview() {
  return import('./InterviewCatalog').then(module => (interviewModule = module));
}
const InterviewCatalog = lazy(() => loadInterview().then(module => ({ default: module.InterviewCatalog })));
const myCode = 'my-code';
const firstSample = exampleNames[0];
const sortingDemo: DocumentSource = {
  key: 'bubble-demo', title: 'Bubble sort',
  code: demoCode,
};
const media = window.matchMedia('(max-width: 760px)');
const subscribeRuntime = (listener: () => void) => Engine.subscribe(listener);
const runtimeStatus = () => Engine.status;

function warmPythonOnIntent() {
  if (!canPreload() || pressure.busy()) return;
  void Engine.init();
  void PythonEditor.preload().catch(() => {});
}
const horizontalDefault: Layout = { editor: 36, results: 64 };
const writeDefault: Layout = { editor: 55, results: 45 };
const noPins: ReadonlyMap<string, string> = new Map();
const layoutKey = 'dryrun.panels.v1.';
type WorkspaceTab = 'code' | 'visualize' | 'inspect';

const workspaceTabs = [['code', 'Code', CodeXml], ['visualize', 'Canvas', Activity], ['inspect', 'State', ListTree]] as const;
function readLayout(key: string, fallback: Layout): Layout {
  const { editor, results } = readStored(layoutKey + key, fallback);
  return Number.isFinite(editor) && Number.isFinite(results) && editor > 0 && results > 0 &&
    Math.abs(editor + results - 100) < 0.1 ? { editor, results } : fallback;
}
function readDraft() {
  const value = readStored(draftKey, '');
  return typeof value === 'string' ? value : '';
}
function readMode(): Mode {
  return parseRoute(location).mode;
}

function exampleDocument(key: string): DocumentSource | undefined {
  return Object.hasOwn(SAMPLES, key) ? { key, code: SAMPLES[key as ExampleName] } : undefined;
}

let courseData: typeof import('./courseData') | undefined;
const isCourseExample = () => parseRoute(location).key?.startsWith('course:');
async function loadCourseExamples() {
  courseData = await import('./courseData');
}

function catalogDocument(key: string): DocumentSource | undefined {
  if (key.startsWith('course:')) return courseData?.courseDocument(key);
  return key === sortingDemo.key ? sortingDemo : interviewModule?.interviewDocument(key) ?? exampleDocument(key);
}

function readCatalogDocument(mode: Mode) {
  if (mode !== 'watch' && mode !== 'inspect' && mode !== 'write') return;
  const { key } = parseRoute(location);
  return key ? catalogDocument(key) : undefined;
}

const isInterviewLesson = () => parseRoute(location).key?.startsWith('interview:');

function catalogDraft(original: DocumentSource, drafts = readStored<Record<string, string>>(catalogDraftKey, {})): DocumentSource {
  const code = drafts[original.key];
  if (typeof code !== 'string' || code === original.code) return original;
  return { key: original.key, title: original.title, description: original.description, code };
}

function currentPagePath() {
  return location.pathname.replace(/\/index\.html$/, '/').replace(/\/?$/, '/');
}

function App() {
  const [draft, setDraft] = useState(readDraft);
  const [catalogDrafts, setCatalogDrafts] = useState(() => readStored<Record<string, string>>(catalogDraftKey, {}));
  const [docKey, setDocKey] = useState<string>(() => {
    const initial = readMode();
    return readCatalogDocument(initial)?.key ?? (initial === 'write' || (initial === 'inspect' && readDraft()) ? myCode : firstSample);
  });
  const [prefs, setPrefs] = useState(loadPreferences);
  const [mode, setMode] = useState(readMode);
  const [openedInterview, setOpenedInterview] = useState(mode === 'interview');
  const modeRef = useRef(mode);
  const focusedMode = useRef(mode);
  const [immersed, setImmersed] = useState(false);
  const [inspectFullscreen, setInspectFullscreen] = useState(false);
  const workspace = useRef<HTMLElement>(null);
  const watchExpand = useRef<HTMLButtonElement>(null);
  const inspectExpand = useRef<HTMLButtonElement>(null);
  const inspectFullRequest = useRef(false);
  const inspectNative = useRef(false);
  const watching = mode === 'watch';
  const writing = mode === 'write';
  const inspecting = mode === 'inspect';
  const [playback, dispatch] = useReducer(playbackReducer, initialPlayback);
  const pause = useCallback(() => dispatch({ type: 'pause' }), []);
  useEffect(() => {
    const onVisibility = () => { if (document.hidden) pause(); };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [pause]);
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>('visualize');
  const [inspectionTab, setInspectionTab] = useState<InspectionTab>('variables');
  const [inspectView, setInspectView] = useState<PlaybackView>('visuals');
  const [inspectTreeFit, setInspectTreeFit] = useState(true);
  const [elapsed, setElapsed] = useState<number>();
  const [terminalOutput, setTerminalOutput] = useState('');
  const [consoleResult, setConsoleResult] = useState<Step>();
  const [terminalPrompt, setTerminalPrompt] = useState<{ limit: number; send: (line: string) => boolean } | null>(null);
  const [selections, setSelections] = useState<Record<string, VisualSelection>>({});
  const [focusedVariable, setFocusedVariable] = useState('');
  const [pinnedVariables, setPinnedVariables] = useState<ReadonlyMap<string, string>>(noPins);
  const [hiddenVariables, setHiddenVariables] = useState<ReadonlySet<string>>(new Set());
  const [replacement, setReplacement] = useState<string | null>(null);
  const [editorRevision, setEditorRevision] = useState(0);
  const [draftIssue, setDraftIssue] = useState<{ source: string; step: Step } | null>(null);
  const [horizontal, setHorizontal] = useState(() => readLayout('horizontal', horizontalDefault));
  const [writeLayout, setWriteLayout] = useState(() => readLayout('write', writeDefault));
  const [showStepNote, setShowStepNote] = useState(false);
  const [showInspector, setShowInspector] = useState(false);
  const variablesButton = useRef<HTMLButtonElement>(null);
  const replaceDialog = useRef<HTMLDialogElement>(null);
  const request = useRef(0);
  const lastRequest = useRef<DocumentSource | undefined>(undefined);
  const original = useMemo(() => catalogDocument(docKey), [docKey]);
  const problem = interviewModule?.problemByPath.get(currentPagePath());
  const documentSource = useMemo(() => original ? catalogDraft(original, catalogDrafts) : {
    key: docKey, code: draft,
  }, [catalogDrafts, docKey, draft, original]);
  const source = documentSource.code;
  const visibleDocument = useRef({ key: docKey, code: source });
  visibleDocument.current = { key: docKey, code: source };
  const mobile = useSyncExternalStore(callback => { media.addEventListener('change', callback); return () => media.removeEventListener('change', callback); }, () => media.matches);
  const { replay, index, pending, playing } = playback;
  const busy = useSyncExternalStore(pressure.subscribe, pressure.busy);
  const motion = playback.motion && !busy;
  const currentReplay = useRef(replay);
  currentReplay.current = replay;
  const isRunning = useRef(false);
  // Only the most recent console run is reusable. Never persist input or traces.
  const recorded = useRef<{ source: DocumentSource; trace?: Trace; inputs: string[] } | null>(null);
  const cancelRun = useCallback(() => {
    if (!isRunning.current) return;
    isRunning.current = false;
    ++request.current;
    Engine.stop();
    lastRequest.current = undefined;
    setTerminalPrompt(null);
    dispatch({ type: 'error', error: '' });
  }, []);
  const pythonStatus = useSyncExternalStore(subscribeRuntime, runtimeStatus);
  const step = replay?.steps[index], previous = replay?.steps[index - 1];
  const decision = replay?.watch.backtracking?.decisions.get(index);
  const allWatchSteps = prefs.watchSteps ?? Boolean(replay?.source.lesson);
  const watchStepsPreference = useRef(prefs.watchSteps);
  watchStepsPreference.current = prefs.watchSteps;
  const showFullscreenVariables = inspectFullscreen && Boolean(prefs.inspectFullscreenVariables);
  const variablesOpen = inspectFullscreen ? showFullscreenVariables : showInspector;
  const draftHasChanges = replay?.source.key === myCode && draft !== replay.source.code;
  const explainedLine = showStepNote && currentLine(step, previous);
  const updates = showStepNote ? frameVariables(step, previous).filter(item => item.changed && !hiddenVariables.has(item.name)) : [];
  const lines = useMemo(() => replay?.source.code.split('\n') ?? [], [replay]);
  const sameSource = replay?.source.key === docKey && replay?.source.code === source;
  const terminalMatches = lastRequest.current?.key === docKey && (pending || lastRequest.current.code === source);
  const activeSelectionKey = writing ? docKey : replay?.source.key ?? docKey;
  const selection = Object.hasOwn(selections, activeSelectionKey) ? selections[activeSelectionKey] : null;
  const automatic = useRef(selection === null);
  automatic.current = selection === null;
  function chooseVisuals(next: VisualSelection) {
    setSelections(old => ({ ...old, [activeSelectionKey]: next }));
  }
  const inspectedSource = inspecting ? replay?.source : undefined;
  const editorCode = inspectedSource?.code ?? source;
  const editorKey = inspectedSource?.key ?? docKey;
  const editorMatches = inspecting ? Boolean(replay) : sameSource;
  const issue = writing && draftIssue?.source === source ? draftIssue.step : undefined;
  const editorStep = issue ?? (inspecting && editorMatches ? step : undefined);
  const activeWorkspaceTab = writing ? 'code' : inspectFullscreen && mobile ? 'visualize' : workspaceTab;
  const handledUrl = useRef('');
  const navigate = useCallback((target: Mode, source?: DocumentSource) => {
    const route = routeFor(target, source?.key);
    if (location.pathname + location.hash === route && modeRef.current === target) return;
    cancelRun();
    history.pushState(null, '', route);
    handledUrl.current = location.href;
    modeRef.current = target;
    if (target === 'write' || source) setDocKey(source?.key ?? myCode);
    setMode(target);
    pause();
  }, [cancelRun, pause]);
  const openExamples = useCallback(() => navigate('library'), [navigate]);
  useEffect(() => {
    if (focusedMode.current === mode) return;
    focusedMode.current = mode;
    if (mode === 'interview' || inspectFullscreen) return;
    const target = mode === 'library' ? '#library-title' : mode === 'watch' ? '.watch-player'
      : mode === 'inspect' && mobile && workspaceTab !== 'code' ? '.workspace-tabs [aria-current="page"]' : '.editor-pane h2';
    const frame = requestAnimationFrame(() => document.querySelector<HTMLElement>(target)?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, [mode, mobile, workspaceTab, inspectFullscreen]);
  // Playback consumes the recorded trace. Only the editor needs a standby.
  useEffect(() => {
    if (!writing) Engine.discardStandby();
    const check = () => { if (!canPreload()) Engine.discardStandby(); };
    document.addEventListener('visibilitychange', check);
    return () => document.removeEventListener('visibilitychange', check);
  }, [writing]);
  const preparePython = writing && !terminalMatches && !sameSource;
  useEffect(() => {
    if (preparePython && !Engine.ready && !document.hidden) void Engine.init();
  }, [preparePython]);
  useEffect(() => {
    // A page in browser history should not keep a Python worker alive.
    // Release unused workers on long pauses, including speculative warmups.
    let timer: number | undefined;
    const release = () => { if (!isRunning.current) Engine.releaseIdle(); };
    const update = () => {
      clearTimeout(timer);
      if (window.document.hidden || !writing) timer = window.setTimeout(release, 30000);
      else if (preparePython && !isRunning.current && !Engine.ready) void Engine.init();
    };
    const leave = () => {
      clearTimeout(timer);
      cancelRun();
      Engine.releaseIdle();
    };
    if (!writing) timer = window.setTimeout(release, 30000);
    window.addEventListener('pagehide', leave);
    window.addEventListener('pageshow', update);
    document.addEventListener('visibilitychange', update);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pagehide', leave);
      window.removeEventListener('pageshow', update);
      document.removeEventListener('visibilitychange', update);
    };
  }, [writing, preparePython, cancelRun]);

  const enterInspectFullscreen = useCallback(() => {
    const element = workspace.current;
    if (!element) return;
    inspectFullRequest.current = true;
    setInspectFullscreen(true);
    requestAnimationFrame(() => {
      const target = modeRef.current === 'write' ? element.querySelector<HTMLElement>('.write-fullscreen-exit') : inspectExpand.current;
      (target ?? element).focus({ preventScroll: true });
    });
    void element.requestFullscreen?.().then(() => {
      if (document.fullscreenElement !== element) return;
      if (inspectFullRequest.current) inspectNative.current = true;
      else void document.exitFullscreen().catch(() => {});
    }).catch(() => {});
  }, []);

  const exitInspectFullscreen = useCallback(() => {
    inspectFullRequest.current = false;
    inspectNative.current = false;
    setInspectFullscreen(false);
    if (workspace.current && document.fullscreenElement === workspace.current) void document.exitFullscreen().catch(() => {});
    requestAnimationFrame(() => {
      const target = modeRef.current === 'write' ? document.querySelector<HTMLElement>('.write-run')
        : inspectExpand.current ?? document.querySelector<HTMLElement>('.workspace-tabs [aria-current="page"]');
      target?.focus({ preventScroll: true });
    });
  }, []);

  const run = useCallback(async (document: DocumentSource, destination: RunDestination | null = 'watch', intro = false, interactive = false, outputOnly = false) => {
    isRunning.current = true;
    const id = ++request.current;
    const origin = modeRef.current;
    const started = performance.now();
    let inputWait = 0;
    const last = recorded.current;
    const cached = !outputOnly && last?.source.key === document.key && last.source.code === document.code ? last : null;
    recorded.current = null;
    if (cached?.trace) Engine.discardStandby();
    if (!cached) {
      setElapsed(undefined);
      setConsoleResult(undefined);
    }
    lastRequest.current = document;
    setTerminalPrompt(null);
    setTerminalOutput('');
    dispatch({ type: 'run' });
    try {
      const sample = !document.key.startsWith('course:') && catalogDocument(document.key)?.code === document.code;
      const inputs: string[] = [];
      let nextInput = 0;
      const execution = cached?.trace ?? Engine.run(document.code, {
        sample, outputOnly,
        onOutput: interactive ? (output: string) => { if (id === request.current) setTerminalOutput(output); } : undefined,
        onPrompt: interactive ? (output: string, limit: number, send: (line: string) => boolean) => {
          if (id !== request.current) return;
          if (cached && nextInput < cached.inputs.length && send(cached.inputs[nextInput++])) return;
          const prompted = performance.now();
          setTerminalOutput(output);
          setTerminalPrompt({ limit, send: line => {
            if (!send(line)) return false;
            inputWait += performance.now() - prompted;
            if (outputOnly) inputs.push(line);
            setTerminalPrompt(null);
            setTerminalOutput(output + line + '\n');
            return true;
          } });
        } : undefined,
      });
      const [trace, analysis] = await Promise.all([execution, outputOnly ? null : import('./createReplay')]);
      if (id !== request.current) return;
      if (!trace) throw Error('Run interrupted. Select Run to try again.');
      isRunning.current = false;
      if (!cached) setElapsed(Math.round(performance.now() - started - inputWait));
      if (!analysis) {
        const finalStep = trace.at(-1);
        const reusable = trace.length > 1 || finalStep?.syntax || sample;
        recorded.current = { source: document, trace: reusable ? trace : undefined, inputs: reusable ? [] : inputs };
        // Load playback code after output is available, off the first-run path.
        if (canPreload()) void Promise.all([import('./createReplay'), Stage.preload(), Watch.preload()]).catch(() => {});
        setConsoleResult(finalStep);
        setDraftIssue(finalStep?.syntax ? { source: document.code, step: finalStep } : null);
        dispatch({ type: 'console-ready' });
        return;
      }
      const result = analysis.createReplay(id, document, trace);
      if (!sample && result.steps[0]?.syntax) {
        setDraftIssue({ source: document.code, step: result.steps[0] });
        dispatch({ type: 'error', error: '' });
        return;
      }
      if (!sample) setDraftIssue(null);
      setFocusedVariable('');
      setShowInspector(false);
      setShowStepNote(false);
      setInspectionTab('variables');
      setPinnedVariables(noPins);
      setHiddenVariables(new Set());
      setInspectView('visuals');
      setInspectTreeFit(true);
      const same = visibleDocument.current.key === document.key && visibleDocument.current.code === document.code;
      const showWatch = (destination === 'watch' || intro) && same && origin === modeRef.current && !result.steps[0]?.syntax;
      dispatch({ type: 'ready', replay: result, watch: showWatch, allSteps: watchStepsPreference.current ?? Boolean(document.lesson) });
      const start = result.watch.auto?.start;
      if (!showWatch && automatic.current && start) dispatch({ type: 'seek', index: start });
      if (document.key === sortingDemo.key && showWatch && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        dispatch({ type: 'play', watch: true, allSteps: watchStepsPreference.current ?? false });
      }
      if (destination && same && origin === modeRef.current) {
        if (!showWatch) setWorkspaceTab('visualize');
        navigate(showWatch ? 'watch' : 'inspect', document);
        if (destination === 'inspect-fullscreen' && inspectFullRequest.current) {
          requestAnimationFrame(() => inspectExpand.current?.focus({ preventScroll: true }));
        }
      }
    } catch (error) {
      if (id !== request.current) return;
      if (isRunning.current) Engine.stop();
      if (origin !== 'write') lastRequest.current = undefined;
      dispatch({ type: 'error', error: error instanceof Error ? error.message : String(error) });
    } finally {
      if (id === request.current) {
        isRunning.current = false;
        setTerminalPrompt(null);
        if (destination === 'inspect-fullscreen' && inspectFullRequest.current && modeRef.current !== 'inspect') exitInspectFullscreen();
      }
    }
  }, [exitInspectFullscreen, navigate]);

  useEffect(() => {
    let cancelled = false;
    handledUrl.current = '';
    const restore = async () => {
      const url = location.href;
      // A fragment change may deliver both events for one history entry.
      if (url === handledUrl.current) return;
      handledUrl.current = url;
      if (isLanding()) {
        location.reload();
        return;
      }
      cancelRun();
      pause();
      if (!interviewModule && isInterviewLesson()) {
        await loadInterview().catch(() => {});
        if (cancelled || location.href !== url) return;
      }
      if (!courseData && isCourseExample()) {
        await loadCourseExamples().catch(() => {});
        if (cancelled || location.href !== url) return;
      }
      const route = parseRoute(location);
      let target = route.mode;
      const original = readCatalogDocument(target);
      const prior = currentReplay.current;
      const playback = target === 'inspect' || target === 'watch';
      const custom = location.pathname.startsWith(compiler) || Boolean(readDraft());
      if (route.invalid || route.key && !original && target !== 'library' && target !== 'interview') {
        target = route.key?.startsWith('interview:') ? 'interview' : 'library';
      } else if (playback && !original && custom && prior?.source.key !== myCode) {
        // Reloading a shared URL must never execute a local draft.
        target = 'write';
      }
      const doc = original ? catalogDraft(original) : undefined;
      const matchesReplay = doc ? prior?.source.key === doc.key && prior.source.code === doc.code : prior?.source.key === myCode;
      if (playback && original && doc?.code !== original.code && !matchesReplay) target = 'write';
      const key = original?.key ?? (target === 'write' || matchesReplay ? myCode : firstSample);
      const next = routeFor(target, key);
      if (location.pathname + location.hash !== next) history.replaceState(null, '', next);
      handledUrl.current = location.href;
      modeRef.current = target;
      setMode(target);
      if (target === 'library' || target === 'interview') return;
      setDocKey(key);
      setWorkspaceTab(target === 'write' ? 'code' : 'visualize');
      if (target === 'write' || matchesReplay) return;
      const source = original ?? exampleDocument(firstSample)!;
      visibleDocument.current = source;
      void run(source, null, target === 'watch');
    };
    void restore();
    window.addEventListener('popstate', restore);
    window.addEventListener('hashchange', restore);
    return () => {
      cancelled = true;
      window.removeEventListener('popstate', restore);
      window.removeEventListener('hashchange', restore);
    };
  }, [cancelRun, pause, run]);
  useEffect(() => { if (mode === 'interview') setOpenedInterview(true); }, [mode]);

  useEffect(() => saveStored(draftKey, draft), [draft]);
  useEffect(() => saveStored(catalogDraftKey, catalogDrafts), [catalogDrafts]);
  useEffect(() => saveStored(preferencesKey, prefs), [prefs]);
  useEffect(() => { applyTheme(prefs.theme); }, [prefs.theme]);
  useEffect(() => {
    if (!playing) return;
    const hold = watching && prefs.speed === 560 && (decision?.landmark === 'First complete path' || decision?.landmark === 'First undo');
    const timer = window.setTimeout(() => dispatch({ type: 'tick', watch: watching, allSteps: allWatchSteps }), hold ? 1100 : prefs.speed);
    return () => clearTimeout(timer);
  }, [playing, prefs.speed, watching, allWatchSteps, index, decision]);
  useEffect(() => {
    if (!inspectFullscreen) return;
    if (!inspecting && !writing) { exitInspectFullscreen(); return; }
    const handleChange = () => {
      if (document.fullscreenElement === workspace.current) inspectNative.current = true;
      else if (inspectNative.current) exitInspectFullscreen();
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        exitInspectFullscreen();
      } else if (!pending && event.target === inspectExpand.current && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
        event.preventDefault();
        dispatch({ type: 'step', index: event.key === 'ArrowLeft' ? -1 : 1 });
      } else if (event.key === 'Tab') {
        const controls = [...(workspace.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), summary, [tabindex]') ?? [])]
          .filter(element => element.tabIndex >= 0 && element.getClientRects().length > 0);
        const boundary = event.shiftKey ? controls[0] : controls.at(-1);
        if (boundary && document.activeElement === boundary) {
          event.preventDefault();
          (event.shiftKey ? controls.at(-1) : controls[0])?.focus();
        }
      }
    };
    document.addEventListener('fullscreenchange', handleChange);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('fullscreenchange', handleChange);
      document.removeEventListener('keydown', handleKey);
    };
  }, [exitInspectFullscreen, inspectFullscreen, inspecting, writing, pending]);
  useEffect(() => {
    if (replacement !== null) replaceDialog.current?.showModal();
    else replaceDialog.current?.close();
  }, [replacement]);

  const watchStack = prefs.explicitStack === true;
  function toggleVariables() {
    if (inspectFullscreen) {
      setPrefs(old => ({ ...old, inspectFullscreenVariables: !old.inspectFullscreenVariables }));
    } else {
      setInspectionTab('variables');
      setShowInspector(!showInspector || inspectionTab !== 'variables');
    }
  }
  function openCatalogDocument(document: DocumentSource) {
    setWorkspaceTab('code');
    navigate('write', document);
  }
  function chooseSample(name: ExampleName) {
    openCatalogDocument({ key: name, code: SAMPLES[name] });
  }
  function openDemo() {
    visibleDocument.current = sortingDemo;
    navigate('watch', sortingDemo);
    void run(sortingDemo, null, true);
  }
  function openMyCode() {
    setDocKey(myCode);
    navigate('write');
    setWorkspaceTab('code');
    dispatch({ type: 'pause' });
  }
  function loadDraft(text: string, confirmed = false) {
    if (draft.trim() && draft !== text && !confirmed) {
      setReplacement(text);
      return;
    }
    setReplacement(null);
    setDraft(text);
    setEditorRevision(value => value + 1);
    openMyCode();
  }
  function hideVariable(name: string) {
    setHiddenVariables(names => new Set([...names, name]));
    setFocusedVariable(current => current === name ? '' : current);
  }
  function togglePin(id: string, name: string) {
    setPinnedVariables(previous => {
      const next = new Map(previous);
      if (next.has(id)) next.delete(id);
      else next.set(id, name);
      return next;
    });
  }
  function restoreVariables() {
    setHiddenVariables(new Set());
  }
  function runCurrent(destination: RunDestination = writing ? 'output' : 'inspect') {
    if (!source.trim() || pending) return;
    if (destination === 'output') {
      trackAction('run_code');
      void run(documentSource, null, false, true, true);
      return;
    }
    if (writing && sameSource && !playback.error) {
      if (destination === 'watch') {
        const first = replay?.watch.beats[0]?.index ?? 0;
        if (!allWatchSteps && index < first) dispatch({ type: 'seek', index: first });
        navigate('watch', documentSource);
      }
      else {
        inspectMoment();
        if (destination === 'inspect-fullscreen') enterInspectFullscreen();
      }
      return;
    }
    if (destination === 'inspect-fullscreen') enterInspectFullscreen();
    void run(documentSource, destination, false, writing);
  }
  function runUpdatedDraft() {
    if (!draft.trim() || pending) return;
    openMyCode();
    void run({ key: myCode, code: draft }, 'inspect', false, true);
  }
  function inspectMoment(output = false, code = false) {
    setWorkspaceTab(output ? 'inspect' : code ? 'code' : 'visualize');
    if (output) {
      setInspectionTab('output');
      setShowInspector(true);
    }
    navigate('inspect', replay?.source);
  }
  useEffect(() => {
    function keyboard(event: KeyboardEvent) {
      if (event.defaultPrevented || event.altKey || pending || replacement !== null ||
        document.querySelector('dialog[open]')) return;
      if (writing && !inspectFullscreen && (event.metaKey || event.ctrlKey) && event.shiftKey && event.key === 'Enter') {
        event.preventDefault();
        if (!event.repeat) runCurrent('inspect-fullscreen');
        return;
      }
      if (!inspecting && !watching) return;
      const typing = event.target instanceof Element && event.target.closest('input:not([type="range"]), textarea, select, [contenteditable], [role="textbox"]');
      if (!typing && !event.metaKey && !event.ctrlKey && !event.shiftKey && replay) {
        const key = event.key.toLowerCase();
        if (key === 'f' || key === 'k' || key === '[' || key === ']') {
          event.preventDefault();
          if (event.repeat) return;
          if (key === 'f') {
            if (watching) watchExpand.current?.click();
            else if (inspectFullscreen) exitInspectFullscreen();
            else enterInspectFullscreen();
          } else if (key === 'k') dispatch({ type: 'play', watch: watching, allSteps: allWatchSteps });
          else setPrefs(old => {
            const i = playbackSpeeds.findIndex(ms => ms === old.speed);
            return { ...old, speed: playbackSpeeds[i + (key === ']' ? 1 : -1)] ?? old.speed };
          });
          return;
        }
      }
      if (event.target instanceof Element &&
        event.target.closest('dialog,input,textarea,select,button,summary,[contenteditable],[role="separator"],[role="tablist"]')) return;
      if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) runCurrent();
      else if (event.key === 'ArrowRight') dispatch(watching ? { type: 'beat', direction: 1, allSteps: allWatchSteps } : { type: 'step', index: 1 });
      else if (event.key === 'ArrowLeft') dispatch(watching ? { type: 'beat', direction: -1, allSteps: allWatchSteps } : { type: 'step', index: -1 });
      else if (event.key === 'Home') dispatch({ type: 'seek', index: watching && !allWatchSteps ? replay?.watch.beats[0]?.index ?? 0 : 0 });
      else if (event.key === 'End') dispatch({ type: 'seek', index: (replay?.steps.length ?? 1) - 1 });
      else if (event.key === ' ' && !event.repeat) dispatch({ type: 'play', watch: watching, allSteps: allWatchSteps });
      else return;
      event.preventDefault();
    }
    window.addEventListener('keydown', keyboard);
    return () => window.removeEventListener('keydown', keyboard);
  });

  useEffect(() => {
    const page = problem?.page ?? pages.find(entry => entry.path === currentPagePath()) ?? pages[0];
    trackPage(page, mode);
    const label = writing ? original?.title : replay?.source.title ?? replay?.source.key;
    document.title = inspecting || watching ? (label === myCode ? 'main.py' : label ?? 'Python') +
      (watching ? ' · Watch' : ' · Visualize') + ' · Dryrun' : page.title;
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', origin + page.path);
    document.querySelector('meta[name="description"]')?.setAttribute('content', page.description);
    for (const [key, value] of Object.entries({ title: page.title, description: page.description, url: origin + page.path })) {
      document.querySelector('meta[property="og:' + key + '"]')?.setAttribute('content', value);
      document.querySelector('meta[name="twitter:' + key + '"]')?.setAttribute('content', value);
    }
    const schema = document.querySelector('script[type="application/ld+json"]');
    if (schema) schema.textContent = JSON.stringify(pageSchema(page, problem?.code));
  }, [mode, original, problem, replay, writing, watching, inspecting]);

  const runMessage = pending ? (terminalPrompt ? 'Waiting for input…' : pythonStatus === 'Ready' || source === original?.code ? 'Running Python…'
    : 'Starting Python…')
    : playback.error || (sameSource ? '' : replay ? (replay.source.key === docKey ? 'Code changed · Run to update' : 'Showing previous replay · Run to update') : '');

  // A native fullscreen workspace cannot display controls outside its subtree.
  const commands = writing && <aside className="compiler-commands" aria-label="Run your Python">
    <WriteToolbar source={source} pending={pending} onRun={runCurrent}
      onExitFullscreen={inspectFullscreen ? exitInspectFullscreen : undefined}
      selection={selection} onSelection={chooseVisuals} onStop={() => {
        cancelRun();
        lastRequest.current = documentSource;
        dispatch({ type: 'error', error: 'Run stopped.' });
        if (inspectFullRequest.current) exitInspectFullscreen();
      }} />
  </aside>;
  const timeline = inspecting && <Timeline playback={playback} onPause={pause} speed={prefs.speed}
    onSpeed={speed => setPrefs(old => ({ ...old, speed }))}
    onSeek={index => dispatch({ type: 'seek', index })} onStep={index => dispatch({ type: 'step', index })} onPlay={() => dispatch({ type: 'play' })}
    exit={inspectFullscreen && <button ref={inspectExpand} type="button" className="button expand-action exit-inspect"
      aria-label="Exit full screen" title="Exit full screen (Esc or F)" aria-keyshortcuts="F" onClick={exitInspectFullscreen}>
      <Minimize /><span>Exit</span></button>} />;

  return <div className={'app-shell is-' + (watching ? 'watching' : writing ? 'writing' : mode)}
    data-performance={busy ? 'reduced' : 'normal'}
    style={{ '--dur': busy ? '0s' : Math.min(.65, prefs.speed * .6 / 1000) + 's' } as CSSProperties}>
    <header className="topbar" id="app-navbar" hidden={inspectFullscreen} inert={immersed}>
      <button className="skip-link" type="button" onClick={() => document.querySelector<HTMLElement>('.app-shell main:not([hidden])')?.focus()}>Skip to content</button>
      <a href="/" className="identity" aria-label="Dryrun home"><span className="brand-icon" aria-hidden="true"><svg viewBox="0 0 36 36" fill="currentColor">
        <path d="M3 8a4 4 0 0 1 6-3.45l17.5 10a4 4 0 0 1 0 6.9L9 31.45A4 4 0 0 1 3 28Z" />
        <path d="M12 13l9 5-9 5Z" fill="var(--surface)"/>
        <path d="M18 4 31 12q7 6 0 12l-13 8" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" fill="none"/>
      </svg></span><span className="brand-name">dryrun<span>.</span></span></a>
      {writing ? !inspectFullscreen && commands : <nav className="product-nav" aria-label="Dryrun pages">
        {(!replay || !(watching || inspecting) || replay.source.key !== myCode) &&
          <button type="button" aria-current={mode === 'library' ? 'page' : undefined} onClick={openExamples}><BookOpen /><span>Examples</span></button>}
        <button type="button" onClick={openMyCode} onPointerEnter={warmPythonOnIntent} onFocus={warmPythonOnIntent}><CodeXml /><span>Custom code</span></button>
        {!(watching || inspecting) && <a href={interview} aria-current={mode === 'interview' ? 'page' : undefined}
          onClick={follow(() => navigate('interview'))}><GraduationCap /><span>Top Interview 150</span></a>}
        {replay && (inspecting || watching) && <>
          <button type="button" aria-current={inspecting ? 'page' : undefined} onClick={() => { if (!inspecting) inspectMoment(); }}><ListTree /><span>Visualize</span></button>
          {inspecting && !inspectFullscreen && <button ref={inspectExpand} type="button" className="nav-fullscreen"
            title="Visualize in full screen (F)" aria-keyshortcuts="F" aria-label="Visualize in full screen"
            onClick={enterInspectFullscreen}><Maximize /><span>Visualize in full screen</span><span className="short-fullscreen">Full screen</span></button>}
          {!replay.steps[0]?.syntax && <button type="button" aria-current={watching ? 'page' : undefined} onClick={() => navigate('watch', replay.source)}><Activity /><span>Watch</span></button>}
        </>}
      </nav>}
      <div className="top-actions">
        {writing && original && <>
          {original.lesson ? <a className="icon-button" href={interview} title="Back to study plan" aria-label="Back to study plan"
            onClick={follow(() => navigate('interview'))}><GraduationCap /></a> :
            <button type="button" className="icon-button" title="Examples" aria-label="Examples" onClick={openExamples}><BookOpen /></button>}
          <button type="button" className="icon-button" title="Custom code" aria-label="Custom code" onClick={openMyCode}><CodeXml /></button>
        </>}
        {writing && replay && !replay.steps[0]?.syntax && <button type="button" className="icon-button" title="Watch last run"
          aria-label="Watch last run" onClick={() => navigate('watch', replay.source)}><Activity /></button>}
        <Shortcuts onOpen={pause} />
        <ThemeButton theme={prefs.theme} onChange={theme => setPrefs(old => ({ ...old, theme }))} />
      </div>
    </header>

    <Library active={mode === 'library'} onExample={chooseSample} onWrite={openMyCode} onDemo={openDemo} />
    {(openedInterview || mode === 'interview') && <Suspense fallback={mode === 'interview' ? <p className="library-page" role="status">Loading interview problems…</p> : null}>
      <InterviewCatalog active={mode === 'interview'} onBack={openExamples} onLesson={openCatalogDocument} />
    </Suspense>}
    <nav className="workspace-tabs" hidden={!inspecting || inspectFullscreen} aria-label="Workspace sections">
      {workspaceTabs.map(([key, label, Icon]) => <button type="button" key={key} aria-current={workspaceTab === key ? 'page' : undefined}
        onClick={() => setWorkspaceTab(key)}><Icon />{label}</button>)}
    </nav>

    {(writing || inspecting) && <main ref={workspace} className={'workspace' + (writing ? ' write-workspace' : '') + (inspectFullscreen ? ' inspect-fullscreen' : '')}
      hidden={!inspecting && !writing} data-tab={activeWorkspaceTab} tabIndex={-1}
      role={inspectFullscreen ? 'dialog' : undefined} aria-modal={inspectFullscreen || undefined}
      aria-label={inspectFullscreen ? 'Visualize in full screen' : undefined}
      aria-description={inspectFullscreen ? writing ? 'Use the console if your program requests input. Press Escape to leave.' : 'Use the playback controls below the workspace. Press Escape to leave.' : undefined}>
      <h1 className="sr-only">{writing ? original ? (original.title ?? original.key) + ' in Python' : compilerHeading : 'Python visualization'}</h1>
      <div className="workspace-content">
      {inspectFullscreen && commands}
      <Group key={writing ? 'write' : 'inspect'} className="workspace-group" id={writing ? 'write-split' : 'workspace-split'}
        disabled={mobile} defaultLayout={writing ? writeLayout : horizontal}
        onLayoutChanged={(layout, meta) => {
          if (mobile || !meta.isUserInteraction) return;
          if (writing) { setWriteLayout(layout); saveStored(layoutKey + 'write', layout); }
          else { setHorizontal(layout); saveStored(layoutKey + 'horizontal', layout); }
        }}>
        <Panel id="editor" className="editor-panel" minSize="270px">
          <section className="pane editor-pane" aria-label="Code editor">
            {!writing && <div className="pane-header"><div className="pane-title"><CodeXml /><h2 tabIndex={-1}>{editorKey === myCode ? 'Run source' : inspectedSource?.title ?? editorKey}</h2><span className="badge">Python</span></div>
              <button type="button" className="button compact neutral" onClick={() => {
                if (replay?.source.key === myCode && !draftHasChanges) openMyCode();
                else loadDraft(editorCode);
              }}>{editorKey === myCode && !draftHasChanges ? 'Edit code' : 'Edit a copy'}</button>
            </div>}
            <Suspense fallback={<div className="python-editor editor-loading" role="status">Loading editor…</div>}>
              <PythonEditor key={editorKey + ':' + writing + ':' + editorRevision + ':' + (inspecting ? replay?.id : '')}
                title={original?.title ?? original?.key ?? 'main.py'} source={editorCode} readOnly={!writing} onChange={value => {
                if (original) setCatalogDrafts(old => ({ ...old, [original.key]: value }));
                else setDraft(value);
                dispatch({ type: 'pause' });
              }} pending={pending} onRun={() => { if (writing) runCurrent(); }} step={editorStep}
                previous={editorMatches ? previous : undefined} />
            </Suspense>
            {writing && <div className="editor-foot"><span>{original && source !== original.code ? 'Edited locally' : original ? 'Editable example' : 'Local draft'}</span><span>Run <kbd>Ctrl / ⌘</kbd> <kbd>Enter</kbd></span></div>}
            {writing && <span id="python-editor-shortcuts" className="sr-only">Press Ctrl and Space for suggestions. Press Escape then Tab to leave the editor.</span>}
            {(inspecting || writing) && editorStep?.error && <div className="editor-error" role="status"><CircleAlert /><span>Line {editorStep.l || '—'}{editorStep.syntax?.column ? ', column ' + editorStep.syntax.column : ''} · {editorStep.error}</span></div>}
          </section>
        </Panel>
        <Separator className="splitter vertical-splitter" id="resize-editor" aria-label={writing ? 'Resize editor and console' : 'Resize editor and visualization'} />
        <Panel id="results" className="results-panel" minSize={writing ? '255px' : '330px'}>
          {writing && <WriteConsole key={docKey} keepStudy={problem && source === problem.code}
            study={!original ? <StudyNote /> : docKey.startsWith('course:') ? <section className="study-note">
              <h2>{original.title}</h2>
              <p>Run this example, change an input or choose Visualize to trace the code. Your main draft stays separate.</p>
              <a href={courseData?.patterns.some(p => 'course:' + p.id === docKey) ? roadmap + docKey.slice(7) + '/' : roadmap + '#' + docKey.slice(7)}>Back to the lesson</a>
            </section> : problem && interviewModule && source === problem.code
              ? <interviewModule.InterviewStudy problem={problem} /> : !original.lesson && source === original.code && Object.hasOwn(SAMPLES, docKey)
              ? <StudyNote sample={docKey as ExampleName} /> : undefined}
            elapsed={terminalMatches ? elapsed : undefined} pending={pending} pendingMessage={runMessage}
            terminalOutput={terminalMatches ? terminalOutput : ''} prompt={terminalMatches ? terminalPrompt : null}
            error={(terminalMatches && playback.error) || issue?.error || (terminalMatches ? consoleResult?.error : undefined) || (sameSource && !(terminalMatches && consoleResult) ? replay?.steps.at(-1)?.error ?? '' : '')}
            output={terminalMatches && consoleResult ? consoleResult.out : sameSource && !issue && !playback.error ? replay?.steps.at(-1)?.out : undefined} />}
          {inspecting && <div className="inspect-results">
            <div className="visualization-panel" hidden={mobile && activeWorkspaceTab === 'inspect'}>
              <section className="pane visualization" aria-label="Visualization">
                <div className="pane-header visualization-header">
                  <PlaybackTabs id="inspect-view" view={inspectView} onChange={setInspectView} />
                  <div className="stage-actions">
                    {!inspectFullscreen && replay?.source.key.startsWith('interview:') && <a href={interview} className="button neutral compact inspect-study-back"
                      onClick={follow(() => navigate('interview'))}>Back to study plan</a>}
                    {!inspectFullscreen && step?.done && step.out && <button type="button" className="button neutral compact stage-output" aria-label="Open output" title="Open output"
                      onClick={() => inspectMoment(true)}><FileOutput /><span>Output</span></button>}
                    {selection !== null && <button type="button" className="button neutral compact"
                      onClick={() => chooseVisuals(null)}>Use automatic</button>}
                    {focusedVariable && <button type="button" className="button compact neutral clear-focus" onClick={() => setFocusedVariable('')} aria-label="Clear variable focus"><X />{focusedVariable}</button>}
                    <button type="button" className="button neutral compact fullscreen-step-toggle" title="Step explanation" aria-label="Step explanation" aria-pressed={showStepNote} aria-controls={showStepNote ? 'step-explanation' : undefined}
                      onClick={() => setShowStepNote(open => !open)}><MessageCircleQuestion /><span>Explain</span></button>
                    {(!mobile || inspectFullscreen) && <button ref={variablesButton} type="button" className="button neutral compact fullscreen-variable-toggle"
                      aria-label="Show variables" title={variablesOpen && (inspectFullscreen || inspectionTab === 'variables') ? 'Hide variables' : 'Show variables'}
                      aria-controls={variablesOpen ? inspectFullscreen ? 'inspect-fullscreen-variables' : 'inspector-region' : undefined}
                      aria-pressed={variablesOpen && (inspectFullscreen || inspectionTab === 'variables')}
                      onClick={toggleVariables}><Variable /><span>Variables</span></button>}
                  </div>
                </div>
                {(pending || playback.error) && <div className={'run-message' + (playback.error ? ' error' : '')} role={playback.error ? 'alert' : 'status'}>{runMessage}</div>}
                {draftHasChanges && <div className="run-message replay-version">
                  <span>Viewing last run · draft has changes</span>
                  <button type="button" className="button neutral compact" disabled={pending || !draft.trim()} onClick={runUpdatedDraft}>Run updated draft</button>
                </div>}
                {showStepNote && replay && step && <div id="step-explanation" className={'step-note' + (step.error || step.exc ? ' error-note' : '')} aria-live={playing ? 'off' : 'polite'}>
                  <div><span className="step-kicker">{step.error ? 'Error' : step.exc ? 'Exception' : step.handled ? 'Handled' : index ? 'Step ' + index : 'Start'}</span>
                    <strong>{narrateStep(replay, index, lines)}</strong>
                    {explainedLine && lines[explainedLine - 1] && <div className="step-source"><span>Line {explainedLine}</span><code>{lines[explainedLine - 1].trim()}</code></div>}
                    {updates.length > 0 && <div className="step-updates">{updates.slice(0, 3).map(item =>
                      <div key={item.name}><b>{item.name}</b> <ValueChange {...item} /></div>)}
                      {updates.length > 3 && <small>+{updates.length - 3} more in Variables</small>}
                    </div>}
                    {decision && <span className="step-landmark">{decision.landmark ?? 'Decision'} · {decisionLocation(decision)}</span>}</div>
                </div>}
                {showFullscreenVariables && <VariableSnapshot key={replay?.id} id="inspect-fullscreen-variables" label="Full screen variables" fullscreen
                  pinned={pinnedVariables} onPin={togglePin}
                  step={step} previous={previous} hiddenVariables={hiddenVariables} onHideVariable={hideVariable} onRestoreVariables={restoreVariables} />}
                {inspectView === 'calls' && <CallTreePanel id="inspect-view" replay={replay} index={index} motion={motion} speed={prefs.speed}
                  fit={inspectTreeFit} onFit={setInspectTreeFit} beat={replay?.watch.beats.find(beat => beat.index === index)} />}
                <div className="stage-shell" id="inspect-view-visuals-panel" hidden={inspectView !== 'visuals'} role="tabpanel" aria-labelledby="inspect-view-visuals">
                  <Suspense fallback={<p className="scene-empty" role="status">Preparing the visualization…</p>}>
                  <Stage replay={replay} index={index} focus={focusedVariable} speed={prefs.speed} motion={motion}
                    selection={selection}
                    pinned={pinnedVariables}
                    visible={inspecting && inspectView === 'visuals' && (!mobile || activeWorkspaceTab === 'visualize')} onInteract={pause} desktop={!mobile} />
                  </Suspense>
                </div>
              </section>
            </div>
            {!inspectFullscreen && (mobile ? activeWorkspaceTab === 'inspect' : showInspector) &&
              <Inspector key={replay?.id ?? 0} step={step} previous={previous} tab={inspectionTab} setTab={setInspectionTab} showStack
                hiddenVariables={hiddenVariables} onHideVariable={hideVariable} onRestoreVariables={restoreVariables}
                onClose={() => { setShowInspector(false); variablesButton.current?.focus(); }} focus={focusedVariable} onFocus={name => {
                  setFocusedVariable(old => old === name ? '' : name);
                  if (mobile) setWorkspaceTab('visualize');
                }} />}
          </div>}
        </Panel>
      </Group>
      </div>
      {mobile && inspecting && step?.error && activeWorkspaceTab !== 'code' && <div className="mobile-status" role="status">{step.error}</div>}
      {inspectFullscreen && timeline}
    </main>}

    {watching && (pending || playback.error) && <div className={'watch-status' + (playback.error ? ' error' : '')} role={playback.error ? 'alert' : 'status'}>{runMessage}</div>}
    {watching && <Suspense fallback={<p className="scene-empty" role="status">Opening playback…</p>}>
    <Watch expand={watchExpand} active={watching} replay={replay} index={index} playing={playing} motion={motion} speed={prefs.speed} allSteps={allWatchSteps}
      onMove={direction => dispatch({ type: 'beat', direction, allSteps: allWatchSteps })} onSeek={index => dispatch({ type: 'seek', index })}
      onPlay={() => dispatch({ type: 'play', watch: true, allSteps: allWatchSteps })} onFullscreen={setImmersed}
      onDetail={allSteps => { pause(); setPrefs(old => ({ ...old, watchSteps: allSteps })); }}
      onSpeed={speed => setPrefs(old => ({ ...old, speed }))} onWrite={openMyCode} onInterview={() => navigate('interview')} onExamples={openExamples}
      onPause={pause} onInspect={inspectMoment}
      desktop={!mobile} showStack={watchStack} showVariables={Boolean(prefs.watchVariables)} selection={selection}
      onSelection={chooseVisuals}
      pinned={pinnedVariables} onPin={togglePin}
      hiddenVariables={hiddenVariables} onHideVariable={hideVariable} onRestoreVariables={restoreVariables}
      onStack={() => setPrefs(old => ({ ...old, explicitStack: !watchStack }))}
      onVariables={() => setPrefs(old => ({ ...old, watchVariables: !old.watchVariables }))} />
    </Suspense>}
    {!inspectFullscreen && timeline}
    <dialog ref={replaceDialog} className="draft-dialog" onCancel={() => setReplacement(null)} aria-labelledby="replace-title">
      <h2 id="replace-title">Replace your draft?</h2><p>This will replace the Python code saved on this device.</p>
      <div><button className="button neutral" type="button" autoFocus onClick={() => setReplacement(null)}>Keep draft</button>
        <button className="button primary" type="button" onClick={() => { if (replacement !== null) loadDraft(replacement, true); }}>Replace draft</button></div>
    </dialog>
  </div>;
}

// Recover from stale lazy chunks after a deployment without automatically
// reloading a running program or discarding the saved editor draft.
class AppBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    return this.state.failed ? <main className="boot-page" role="alert">
      <h1>Dryrun couldn’t open this view.</h1>
      <p>Reload to reconnect to the latest version, or return to the examples.</p>
      <button className="button primary" onClick={() => location.reload()}>Reload</button> <a className="button" href="/examples/">Examples</a>
    </main> : this.props.children;
  }
}

const root = createRoot(document.getElementById('root')!);
const startApp = () => root.render(<AppBoundary><App /></AppBoundary>);
const studyPath = currentPagePath();
startAnalytics();
if (isLanding() || studyPath.startsWith(roadmap) || studyPath === visualizer) {
  const url = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (url) trackPage({ path: new URL(url.href).pathname, title: document.title });
}
function isLanding() {
  return currentPagePath() === '/' && !/^#(library|interview|write|watch|inspect)(\?|$)/.test(location.hash);
}
const theme = loadPreferences().theme;
applyTheme(theme);
if (isLanding()) {
  const preload = scheduleCompiler(warmPythonOnIntent, () => Engine.releaseIdle(), window, pressure);
  root.render(<AppBoundary><Landing theme={theme} onIntent={preload.onIntent} onCompiler={() => {
    preload.takeOver();
    history.pushState(null, '', compiler);
    window.scrollTo(0, 0);
    void Engine.init();
    startApp();
  }} onTheme={value => {
    applyTheme(value);
    saveStored(preferencesKey, { ...loadPreferences(), theme: value });
  }} /></AppBoundary>);
} else if (studyPath.startsWith(roadmap)) {
  void import('./Course').then(({ Course }) => root.render(<AppBoundary><Course path={studyPath} /></AppBoundary>));
} else if (studyPath === visualizer) {
  root.render(<StudyPage />);
} else if (isInterviewLesson()) void loadInterview().catch(() => {}).finally(startApp);
else {
  if (studyPath === compiler) {
    void Engine.init();
    void PythonEditor.preload().catch(() => {});
  }
  if (isCourseExample()) void loadCourseExamples().catch(() => {}).finally(startApp);
  else startApp();
}
