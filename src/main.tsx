import { lazy, Suspense, useCallback, useEffect, useMemo, useReducer, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { Group, Panel, Separator, type GroupImperativeHandle, type Layout, type PanelImperativeHandle } from 'react-resizable-panels';
import { Activity, BookOpen, ChevronDown, CircleAlert, CodeXml, FlaskConical, Focus, LayoutPanelTop, ListTree, Maximize, Minimize, Moon, PanelBottomOpen, PanelTopClose, PanelTopOpen, Settings2, Sun, Variable, X } from 'lucide-react';
import { Engine } from '../js/engine/engine.js';
import { SAMPLES } from '../js/samples.js';
import { diffs } from '../js/views/basic.js';
import { narrateStep } from './stepNarration';
import { Inspector, type InspectionTab } from './Inspector';
import { VariableSnapshot } from './VariableSnapshot';
import { Stage } from './Stage';
import { Timeline } from './Timeline';
import { Watch } from './Watch';
import { Library, exampleDescription, exampleNames, type ExampleName } from './Library';
import { WriteConsole, WriteToolbar, type RunDestination } from './WriteGuide';
import { CallTreePanel, PlaybackTabs, type PlaybackView } from './PlaybackViews';
import { VisualPicker, type VisualSelection } from './VisualPicker';
import { decisionLocation } from './backtracking';
import { createReplay, initialPlayback, loadPreferences, playbackReducer, preferencesKey, presets, primaryOptions, readStored, rendererOptions, saveStored, type DocumentSource, type Preset, type Step, type ViewKey } from './workspace';
import '../css/renderers.css';
import '../css/app.css';
import '../css/watch.css';
import '../css/journeys.css';
import '../css/dark.css';
import '@fontsource-variable/space-grotesk';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/600.css';

const draftKey = 'dryrun.draft.v1';
// Keep the existing storage key so saved interview edits still load.
const catalogDraftKey = 'dryrun.interview-drafts.v1';
const PythonEditor = lazy(() => import('./PythonEditor').then(module => ({ default: module.PythonEditor })));
let interviewModule: typeof import('./InterviewCatalog') | undefined;
function loadInterview() {
  return import('./InterviewCatalog').then(module => (interviewModule = module));
}
const InterviewCatalog = lazy(() => loadInterview().then(module => ({ default: module.InterviewCatalog })));
const myCode = 'my-code';
const firstSample = exampleNames[0];
const media = window.matchMedia('(max-width: 760px)');
const subscribeRuntime = (listener: () => void) => Engine.subscribe(listener);
const runtimeStatus = () => Engine.status;
const homepageWarmupDelay = 750;

function canWarmPythonInBackground() {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } };
  return navigator.onLine && document.visibilityState === 'visible' && !connection?.saveData &&
    connection?.effectiveType !== 'slow-2g' && connection?.effectiveType !== '2g';
}

function warmPythonOnIntent() {
  if (canWarmPythonInBackground()) void Engine.init();
}
const horizontalDefault: Layout = { editor: 36, results: 64 };
const writeDefault: Layout = { editor: 55, results: 45 };
const verticalDefault: Layout = { visualization: 78, inspector: 22 };
const stageKeys = rendererOptions.map(([key]) => key);
const noPins: ReadonlyMap<string, string> = new Map();
const layoutKey = 'dryrun.panels.v1.';
type WorkspaceTab = 'code' | 'visualize' | 'inspect';
type Mode = 'library' | 'interview' | 'write' | 'watch' | 'inspect';
const workspaceTabs = [['code', 'Code', CodeXml], ['visualize', 'Canvas', Activity], ['inspect', 'State', ListTree]] as const;
const presetDescriptions = {
  Learn: 'Pattern, step explanation, and variables.',
  Debug: 'Exact source, step explanation, and call stack.',
  Focus: 'Source and visualizations with fewer panels.',
};

function readDraft() {
  const value = readStored(draftKey, '');
  return typeof value === 'string' ? value : '';
}
function readMode(): Mode {
  const route = location.hash.slice(1).split('?')[0];
  return route === 'write' || route === 'watch' || route === 'inspect' || route === 'interview' ? route : 'library';
}

function exampleDocument(key: string): DocumentSource | undefined {
  return Object.hasOwn(SAMPLES, key) ? { key, code: SAMPLES[key as ExampleName] } : undefined;
}

function catalogDocument(key: string) {
  return interviewModule?.interviewDocument(key) ?? exampleDocument(key);
}

function readCatalogDocument(mode: Mode) {
  if (mode !== 'watch' && mode !== 'inspect' && mode !== 'write') return;
  const params = new URLSearchParams(location.hash.split('?')[1]);
  const slug = params.get('lesson');
  const example = params.get('example');
  return slug ? interviewModule?.interviewDocument('interview:' + slug) : example ? exampleDocument(example) : undefined;
}

const isInterviewLesson = () => new URLSearchParams(location.hash.split('?')[1]).has('lesson');

function catalogDraft(original: DocumentSource, drafts = readStored<Record<string, string>>(catalogDraftKey, {})): DocumentSource {
  const code = drafts[original.key];
  if (typeof code !== 'string' || code === original.code) return original;
  return { key: original.key, title: original.title, description: original.description, code };
}

function Popover({ title, icon, children }: { title: string; icon: ReactNode; children: (close: () => void) => ReactNode }) {
  const details = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);
  const close = () => { if (details.current) details.current.open = false; summary.current?.focus(); };
  useEffect(() => {
    function dismiss(event: PointerEvent) {
      if (details.current?.open && event.target instanceof Node && !details.current.contains(event.target)) details.current.open = false;
    }
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, []);
  return <details className={'popover ' + (title === 'View' ? 'view-popover' : 'examples-popover')} ref={details} onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); close(); } }}>
    <summary ref={summary} className="button neutral">{icon}<span>{title}</span><ChevronDown className="chevron" /></summary>
    <div className="popover-content">{children(close)}</div>
  </details>;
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
  const hideNavbar = useRef<HTMLButtonElement>(null);
  const showNavbar = useRef<HTMLButtonElement>(null);
  const inspectExpand = useRef<HTMLButtonElement>(null);
  const inspectFullRequest = useRef(false);
  const inspectNative = useRef(false);
  const watching = mode === 'watch';
  const writing = mode === 'write';
  const inspecting = mode === 'inspect';
  const navbarHidden = prefs.navbarHidden === true;
  const showNavbarControl = navbarHidden && !inspectFullscreen && !immersed;
  const [playback, dispatch] = useReducer(playbackReducer, initialPlayback);
  const pause = useCallback(() => dispatch({ type: 'pause' }), []);
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>('visualize');
  const [inspectionTab, setInspectionTab] = useState<InspectionTab>('variables');
  const [inspectView, setInspectView] = useState<PlaybackView>('visuals');
  const [inspectTreeFit, setInspectTreeFit] = useState(true);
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
  const [horizontal, setHorizontal] = useState(() => readStored(layoutKey + 'horizontal', horizontalDefault));
  const [writeLayout, setWriteLayout] = useState(() => readStored(layoutKey + 'write', writeDefault));
  const [vertical, setVertical] = useState(() => readStored(layoutKey + 'vertical', verticalDefault));
  const split = useRef<GroupImperativeHandle>(null);
  const stacked = useRef<GroupImperativeHandle>(null);
  const inspector = useRef<PanelImperativeHandle>(null);
  const replaceDialog = useRef<HTMLDialogElement>(null);
  const request = useRef(0);
  const lastRequest = useRef<DocumentSource | undefined>(undefined);
  const original = useMemo(() => catalogDocument(docKey), [docKey]);
  const documentSource = useMemo(() => original ? catalogDraft(original, catalogDrafts) : {
    key: docKey, code: draft,
  }, [catalogDrafts, docKey, draft, original]);
  const source = documentSource.code;
  const visibleDocument = useRef({ key: docKey, code: source });
  visibleDocument.current = { key: docKey, code: source };
  const mobile = useSyncExternalStore(callback => { media.addEventListener('change', callback); return () => media.removeEventListener('change', callback); }, () => media.matches);
  const { replay, index, pending, playing } = playback;
  const pythonStatus = useSyncExternalStore(subscribeRuntime, runtimeStatus);
  const step = replay?.steps[index], previous = replay?.steps[index - 1];
  const decision = replay?.watch.backtracking?.decisions.get(index);
  const allWatchSteps = prefs.watchSteps ?? Boolean(replay?.source.lesson);
  const watchStepsPreference = useRef(prefs.watchSteps);
  watchStepsPreference.current = prefs.watchSteps;
  const showStepNote = inspectFullscreen ? prefs.fullscreenSteps !== false : prefs.views.narration;
  const showFullscreenVariables = inspectFullscreen && Boolean(prefs.inspectFullscreenVariables);
  const inspectViews = prefs.views;
  const draftHasChanges = replay?.source.key === myCode && draft !== replay.source.code;
  const lines = useMemo(() => replay?.source.code.split('\n') ?? [], [replay]);
  const sameSource = replay?.source.key === docKey && replay?.source.code === source;
  const terminalMatches = lastRequest.current?.key === docKey && (pending || lastRequest.current.code === source);
  const activeSelectionKey = writing ? docKey : replay?.source.key ?? docKey;
  const selection = Object.hasOwn(selections, activeSelectionKey) ? selections[activeSelectionKey] : null;
  function chooseVisuals(next: VisualSelection) {
    setSelections(old => ({ ...old, [activeSelectionKey]: next }));
  }
  const inspectedSource = inspecting ? replay?.source : undefined;
  const editorCode = inspectedSource?.code ?? source;
  const editorKey = inspectedSource?.key ?? docKey;
  const editorMatches = inspecting ? Boolean(replay) : sameSource;
  const issue = writing && draftIssue?.source === source ? draftIssue.step : undefined;
  const editorStep = issue ?? (editorMatches ? step : undefined);
  const activeWorkspaceTab = writing ? 'code' : inspectFullscreen && mobile ? 'visualize' : workspaceTab;
  const stageVisible = selection !== null || stageKeys.some(key => inspectViews[key]) || inspectFullscreen && pinnedVariables.size > 0;
  const frame = step?.F.at(-1);
  const changes = inspecting && step && previous && showStepNote && step.F.length === previous.F.length ? diffs(previous, step) : [];
  const best = replay?.matches[0];
  const activePreset = (Object.keys(presets) as Preset[]).find(preset =>
    prefs.inspector === presets[preset].inspector &&
    Object.keys(prefs.views).every(key => prefs.views[key as ViewKey] === presets[preset].views[key as ViewKey]));
  const navigate = useCallback((target: Mode, source?: DocumentSource) => {
    let suffix = '';
    if (source && (target === 'watch' || target === 'inspect' || target === 'write')) {
      if (source.key.startsWith('interview:')) suffix = '?lesson=' + source.key.slice('interview:'.length);
      else if (Object.hasOwn(SAMPLES, source.key)) suffix = '?example=' + encodeURIComponent(source.key);
    }
    const hash = '#' + target + suffix;
    if (location.hash === hash) return;
    history.pushState(null, '', hash);
    modeRef.current = target;
    if (target === 'write') setDocKey(source?.key ?? myCode);
    setMode(target);
    pause();
  }, [pause]);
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
  useEffect(() => { if (writing && !Engine.ready) void Engine.init(); }, [writing]);
  useEffect(() => { if (writing && consoleResult && !Engine.ready) void Engine.init(); }, [writing, consoleResult]);
  useEffect(() => {
    if (mode !== 'library') return;
    let delay: number | undefined;
    let idle: number | undefined;
    const cancel = () => {
      if (delay !== undefined) window.clearTimeout(delay);
      if (idle !== undefined) window.cancelIdleCallback(idle);
      delay = idle = undefined;
    };
    const warm = () => {
      idle = undefined;
      if (modeRef.current === 'library' && canWarmPythonInBackground()) void Engine.init();
    };
    const schedule = () => {
      cancel();
      if (Engine.starting || !canWarmPythonInBackground()) return;
      delay = window.setTimeout(() => {
        delay = undefined;
        if (window.requestIdleCallback) idle = window.requestIdleCallback(warm, { timeout: 1000 });
        else warm();
      }, homepageWarmupDelay);
    };
    schedule();
    document.addEventListener('visibilitychange', schedule);
    return () => {
      cancel();
      document.removeEventListener('visibilitychange', schedule);
    };
  }, [mode]);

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
      const target = modeRef.current === 'write' ? workspace.current?.querySelector<HTMLElement>('.write-run')
        : inspectExpand.current ?? document.querySelector<HTMLElement>('.workspace-tabs [aria-current="page"]');
      target?.focus({ preventScroll: true });
    });
  }, []);

  const run = useCallback(async (document: DocumentSource, destination: RunDestination | null = 'watch', intro = false, interactive = false, outputOnly = false) => {
    const id = ++request.current;
    const origin = modeRef.current;
    lastRequest.current = document;
    setTerminalPrompt(null);
    setTerminalOutput('');
    setConsoleResult(undefined);
    dispatch({ type: 'run' });
    try {
      const sample = catalogDocument(document.key)?.code === document.code;
      const trace = await Engine.run(document.code, {
        sample, outputOnly,
        onOutput: interactive ? (output: string) => { if (id === request.current) setTerminalOutput(output); } : undefined,
        onPrompt: interactive ? (output: string, limit: number, send: (line: string) => boolean) => {
          if (id !== request.current) return;
          setTerminalOutput(output);
          setTerminalPrompt({ limit, send: line => {
            if (!send(line)) return false;
            setTerminalPrompt(null);
            setTerminalOutput(output + line + '\n');
            return true;
          } });
        } : undefined,
      });
      if (id !== request.current) return;
      if (!trace) throw Error('Run interrupted. Select Run to try again.');
      if (outputOnly) {
        const finalStep = trace.at(-1);
        setConsoleResult(finalStep);
        setDraftIssue(finalStep?.syntax ? { source: document.code, step: finalStep } : null);
        dispatch({ type: 'console-ready' });
        return;
      }
      const result = createReplay(id, document, trace);
      if (!sample && result.steps[0]?.syntax) {
        setDraftIssue({ source: document.code, step: result.steps[0] });
        dispatch({ type: 'error', error: '' });
        return;
      }
      if (!sample) setDraftIssue(null);
      setFocusedVariable('');
      setPinnedVariables(noPins);
      setHiddenVariables(new Set());
      setInspectView('visuals');
      setInspectTreeFit(true);
      const same = visibleDocument.current.key === document.key && visibleDocument.current.code === document.code;
      const showWatch = (destination === 'watch' || intro) && same && origin === modeRef.current && !result.steps[0]?.syntax;
      dispatch({ type: 'ready', replay: result, watch: showWatch, allSteps: watchStepsPreference.current ?? Boolean(document.lesson) });
      if (destination && same && origin === modeRef.current) {
        if (!showWatch) setWorkspaceTab('visualize');
        navigate(showWatch ? 'watch' : 'inspect', document);
        if (destination === 'inspect-fullscreen' && inspectFullRequest.current) {
          requestAnimationFrame(() => inspectExpand.current?.focus({ preventScroll: true }));
        }
      }
    } catch (error) {
      if (id !== request.current) return;
      if (origin !== 'write') lastRequest.current = undefined;
      dispatch({ type: 'error', error: error instanceof Error ? error.message : String(error) });
    } finally {
      if (id === request.current) {
        setTerminalPrompt(null);
        if (destination === 'inspect-fullscreen' && inspectFullRequest.current && modeRef.current !== 'inspect') exitInspectFullscreen();
      }
    }
  }, [exitInspectFullscreen, navigate]);

  useEffect(() => {
    let cancelled = false;
    const restore = async () => {
      const hash = location.hash;
      if (!interviewModule && isInterviewLesson()) {
        await loadInterview().catch(() => {});
        if (cancelled || location.hash !== hash) return;
      }
      const target = readMode();
      modeRef.current = target;
      if (target === 'write') setDocKey(myCode);
      if (target === 'inspect') setWorkspaceTab('visualize');
      setMode(target);
      pause();
      const original = readCatalogDocument(target);
      if (!original) return;
      setDocKey(original.key);
      if (target === 'write') return;
      const document = catalogDraft(original);
      visibleDocument.current = document;
      if (lastRequest.current?.key !== document.key || lastRequest.current.code !== document.code) void run(document, null, target === 'watch');
    };
    window.addEventListener('popstate', restore);
    window.addEventListener('hashchange', restore);
    return () => {
      cancelled = true;
      window.removeEventListener('popstate', restore);
      window.removeEventListener('hashchange', restore);
    };
  }, [pause, run]);
  useEffect(() => { if (mode === 'interview') setOpenedInterview(true); }, [mode]);

  useEffect(() => {
    const initial = readMode();
    if (initial === 'library' || initial === 'interview' || initial === 'write') return;
    const original = readCatalogDocument(initial);
    if (original) {
      void run(catalogDraft(original), null, initial === 'watch');
      return;
    }
    if (initial === 'watch' || (initial === 'inspect' && !readDraft())) {
      void run({ key: firstSample, code: SAMPLES[firstSample] }, null, initial === 'watch');
    }
  }, [run]);
  useEffect(() => saveStored(draftKey, draft), [draft]);
  useEffect(() => saveStored(catalogDraftKey, catalogDrafts), [catalogDrafts]);
  useEffect(() => saveStored(preferencesKey, prefs), [prefs]);
  useEffect(() => { document.documentElement.dataset.theme = prefs.dark ? 'dark' : 'light'; }, [prefs.dark]);
  useEffect(() => {
    if (!playing) return;
    const hold = watching && prefs.speed === 560 && (decision?.landmark === 'First complete path' || decision?.landmark === 'First undo');
    const timer = window.setTimeout(() => dispatch({ type: 'tick', watch: watching, allSteps: allWatchSteps }), hold ? 1100 : prefs.speed);
    return () => clearTimeout(timer);
  }, [playing, prefs.speed, watching, allWatchSteps, index, decision]);
  useEffect(() => {
    if (mobile || !inspecting) return;
    if (prefs.inspector && !inspectFullscreen) inspector.current?.expand();
    else inspector.current?.collapse();
  }, [mobile, prefs.inspector, inspecting, inspectFullscreen]);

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

  function setStackView(value: boolean) {
    setPrefs(old => ({ ...old, views: { ...old.views, stack: value }, explicitStack: value }));
  }
  const toggle = (key: ViewKey) => {
    if (key === 'stack') setStackView(!inspectViews[key]);
    else setPrefs(old => ({ ...old, views: { ...old.views, [key]: !old.views[key] } }));
  };
  const watchStack = prefs.views.stack && prefs.explicitStack === true;
  function choosePreset(preset: Preset) {
    setPrefs(old => ({ ...old, ...presets[preset] }));
    if (preset === 'Learn') setInspectionTab('variables');
    if (preset === 'Debug') setInspectionTab('stack');
  }
  function resetLayout() {
    setHorizontal(horizontalDefault);
    setVertical(verticalDefault);
    saveStored(layoutKey + 'horizontal', horizontalDefault);
    saveStored(layoutKey + 'vertical', verticalDefault);
    split.current?.setLayout(horizontalDefault);
    stacked.current?.setLayout(verticalDefault);
    setPrefs(old => ({ ...old, inspector: true }));
  }
  function openCatalogDocument(document: DocumentSource) {
    setWorkspaceTab('code');
    navigate('write', document);
  }
  function chooseSample(name: ExampleName) {
    openCatalogDocument({ key: name, code: SAMPLES[name] });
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
  function inspectMoment(output = false) {
    setWorkspaceTab(output ? 'inspect' : 'visualize');
    if (output) {
      setInspectionTab('output');
      setPrefs(old => ({ ...old, inspector: true }));
    }
    navigate('inspect', replay?.source);
  }
  useEffect(() => {
    function keyboard(event: KeyboardEvent) {
      if ((!watching && !inspecting) || pending || event.defaultPrevented || replacement !== null || event.target instanceof Element &&
        event.target.closest('input,textarea,select,button,summary,[contenteditable],[role="separator"],[role="tablist"]')) return;
      if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) runCurrent();
      else if (event.key === 'ArrowRight') dispatch(watching ? { type: 'beat', direction: 1, allSteps: allWatchSteps } : { type: 'step', index: 1 });
      else if (event.key === 'ArrowLeft') dispatch(watching ? { type: 'beat', direction: -1, allSteps: allWatchSteps } : { type: 'step', index: -1 });
      else if (event.key === 'Home') dispatch({ type: 'seek', index: watching && !allWatchSteps ? replay?.watch.beats[0]?.index ?? 0 : 0 });
      else if (event.key === 'End') dispatch({ type: 'seek', index: (replay?.steps.length ?? 1) - 1 });
      else if (event.key === ' ') dispatch({ type: 'play', watch: watching, allSteps: allWatchSteps });
      else return;
      event.preventDefault();
    }
    window.addEventListener('keydown', keyboard);
    return () => window.removeEventListener('keydown', keyboard);
  });

  const runMessage = pending ? (terminalPrompt ? 'Waiting for input…' : pythonStatus === 'Ready' || source === original?.code ? 'Running Python…'
    : pythonStatus === 'Downloading Python…' ? pythonStatus : 'Starting Python…')
    : playback.error || (sameSource ? '' : replay ? (replay.source.key === docKey ? 'Code changed · Run to update' : 'Showing previous replay · Run to update') : '');

  function setNavbarHidden(hidden: boolean) {
    setPrefs(old => ({ ...old, navbarHidden: hidden }));
    requestAnimationFrame(() => (hidden ? showNavbar : hideNavbar).current?.focus({ preventScroll: true }));
  }
  const timeline = inspecting && <Timeline compact={inspectFullscreen} playback={playback} speed={prefs.speed}
    onSpeed={speed => setPrefs(old => ({ ...old, speed }))}
    onSeek={index => dispatch({ type: 'seek', index })} onStep={index => dispatch({ type: 'step', index })} onPlay={() => dispatch({ type: 'play' })} />;

  return <div className={'app-shell is-' + (watching ? 'watching' : writing ? 'writing' : mode) + (showNavbarControl ? ' navbar-hidden' : '')}
    style={{ '--dur': Math.min(.65, prefs.speed * .6 / 1000) + 's' } as CSSProperties}>
    <header className="topbar" id="app-navbar" hidden={inspectFullscreen || navbarHidden} inert={immersed}>
      <button className="skip-link" type="button" onClick={() => document.querySelector<HTMLElement>('.app-shell main:not([hidden])')?.focus()}>Skip to content</button>
      <a href="#" className="identity" aria-label="Dryrun home" onClick={event => { event.preventDefault(); openExamples(); }}><span className="brand-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none">
        <path d="M3 19h18M5 16v-4m5 4V7m5 9v-7m5 7V4" stroke="currentColor" strokeWidth="2" strokeLinecap="square" />
      </svg></span><span className="brand-name">dryrun<span>.</span></span></a>
      <nav className="product-nav" aria-label="Dryrun pages">
        <button type="button" aria-current={mode === 'library' ? 'page' : undefined} onClick={openExamples}><BookOpen /><span>Examples</span></button>
        <button type="button" aria-current={writing ? 'page' : undefined} onClick={openMyCode} onPointerEnter={warmPythonOnIntent} onFocus={warmPythonOnIntent}><CodeXml /><span>Custom code</span></button>
        {replay && (writing || inspecting || watching) && <>
          <button type="button" aria-current={inspecting ? 'page' : undefined} onClick={() => { if (!inspecting) inspectMoment(); }}><ListTree /><span>Visualize</span></button>
          <button type="button" aria-label="Visualize in full screen" onClick={() => { if (!inspecting) inspectMoment(); enterInspectFullscreen(); }}><Maximize /><span>Full screen</span></button>
          {!replay.steps[0]?.syntax && <button type="button" aria-current={watching ? 'page' : undefined} onClick={() => navigate('watch', replay.source)}><Activity /><span>Watch</span></button>}
        </>}
      </nav>
      <div className="top-actions">
        <button type="button" className="icon-button theme-toggle" aria-label="Dark mode" aria-pressed={Boolean(prefs.dark)}
          title={prefs.dark ? 'Switch to light mode' : 'Switch to dark mode'}
          onClick={() => setPrefs(old => ({ ...old, dark: !old.dark }))}>{prefs.dark ? <Sun /> : <Moon />}</button>
        <button ref={hideNavbar} type="button" className="icon-button" aria-label="Hide navbar" title="Hide navbar"
          aria-controls="app-navbar" aria-expanded={true} onClick={() => setNavbarHidden(true)}><PanelTopClose /></button>
        {inspecting && <Popover title="View" icon={<Settings2 />}>{close => <>
          <VisualPicker source={editorCode} selection={selection} onChange={chooseVisuals} />
          <div className="popover-heading">Layout <span>{activePreset ?? 'Custom'}</span></div>
          <div className="presets" aria-label="Layout presets">
            {(['Learn', 'Debug', 'Focus'] as const).map(preset => <button type="button" className="button neutral" key={preset}
              aria-pressed={activePreset === preset} aria-description={presetDescriptions[preset]} title={presetDescriptions[preset]} onClick={() => { choosePreset(preset); close(); }}>
              {preset === 'Learn' ? <BookOpen /> : preset === 'Debug' ? <FlaskConical /> : <Focus />}{preset}</button>)}
          </div>
          <p className="preset-summary">{activePreset ? presetDescriptions[activePreset] : 'Choose a preset or adjust individual settings.'}</p>
          <fieldset className="view-options"><legend>Learning aids</legend>
            {primaryOptions.map(([key, label]) => <label key={key}><input type="checkbox" checked={inspectViews[key]} onChange={() => toggle(key)} />{label}</label>)}
            <label><input type="checkbox" checked={prefs.follow} onChange={() => setPrefs(old => ({ ...old, follow: !old.follow }))} />Follow execution</label>
            {!mobile && <label><input type="checkbox" checked={prefs.inspector} onChange={() => setPrefs(old => ({ ...old, inspector: !old.inspector }))} />Inspector</label>}
          </fieldset>
          <details className="advanced"><summary>Advanced visualizations</summary><fieldset className="view-options" aria-label="Visualization families">
            {rendererOptions.map(([key, label]) => <label key={key}><input type="checkbox" checked={prefs.views[key]} onChange={() => toggle(key)} />{label}</label>)}
          </fieldset></details>
          <button type="button" className="button neutral reset-layout" onClick={() => { resetLayout(); close(); }}>Reset layout</button>
        </>}</Popover>}
      </div>
    </header>
    {showNavbarControl && <button ref={showNavbar} type="button" className="icon-button navbar-restore"
      aria-label="Show navbar" title="Show navbar" aria-controls="app-navbar" aria-expanded={false}
      onClick={() => setNavbarHidden(false)}><PanelTopOpen /></button>}

    <Library active={mode === 'library'} onExample={chooseSample} onWrite={openMyCode} onInterview={() => navigate('interview')} />
    {(openedInterview || mode === 'interview') && <Suspense fallback={mode === 'interview' ? <p className="library-page" role="status">Loading interview problems…</p> : null}>
      <InterviewCatalog active={mode === 'interview'} onBack={openExamples} onLesson={openCatalogDocument} />
    </Suspense>}
    <nav className="workspace-tabs" hidden={!inspecting || inspectFullscreen} aria-label="Workspace sections">
      {workspaceTabs.map(([key, label, Icon]) => <button type="button" key={key} aria-current={workspaceTab === key ? 'page' : undefined}
        onClick={() => setWorkspaceTab(key)}><Icon />{label}</button>)}
    </nav>

    <main ref={workspace} className={'workspace' + (writing ? ' write-workspace' : '') + (inspectFullscreen ? ' inspect-fullscreen' : '')}
      hidden={!inspecting && !writing} data-tab={activeWorkspaceTab} tabIndex={-1}
      role={inspectFullscreen ? 'dialog' : undefined} aria-modal={inspectFullscreen || undefined}
      aria-label={inspectFullscreen ? 'Visualize in full screen' : undefined}
      aria-description={inspectFullscreen ? writing ? 'Use the console if your program requests input. Press Escape to leave.' : 'Use the playback controls below the workspace. Press Escape to leave.' : undefined}>
      <div className="workspace-content" role={writing ? 'complementary' : undefined} aria-label={writing ? 'Run your Python' : undefined}>
      {writing && <WriteToolbar source={source} pending={pending} onRun={runCurrent}
        onExitFullscreen={inspectFullscreen ? exitInspectFullscreen : undefined}
        selection={selection} onSelection={chooseVisuals} onStop={() => {
          ++request.current;
          Engine.stop();
          setTerminalPrompt(null);
          dispatch({ type: 'error', error: 'Run stopped.' });
          if (inspectFullRequest.current) exitInspectFullscreen();
        }} />}
      <Group key={writing ? 'write' : 'inspect'} className="workspace-group" id={writing ? 'write-split' : 'workspace-split'}
        groupRef={writing ? undefined : split} disabled={mobile} defaultLayout={writing ? writeLayout : horizontal}
        onLayoutChanged={(layout, meta) => {
          if (mobile || !meta.isUserInteraction) return;
          if (writing) { setWriteLayout(layout); saveStored(layoutKey + 'write', layout); }
          else { setHorizontal(layout); saveStored(layoutKey + 'horizontal', layout); }
        }}>
        <Panel id="editor" className="editor-panel" minSize="270px">
          <section className="pane editor-pane" aria-label="Code editor">
            <div className="pane-header"><div className="pane-title"><CodeXml /><h2 tabIndex={-1}>{writing ? original?.title ?? original?.key ?? 'main.py' : editorKey === myCode ? 'Run source' : inspectedSource?.title ?? editorKey}</h2>{!writing && <span className="badge">Python</span>}</div>
              {!writing && <button type="button" className="button compact neutral" onClick={() => loadDraft(editorCode)}>Edit a copy</button>}
            </div>
            {(writing || inspecting) && <Suspense fallback={<div className="python-editor editor-loading" role="status">Loading editor…</div>}>
              <PythonEditor key={editorKey + ':' + writing + ':' + editorRevision + ':' + (inspecting ? replay?.id : '')}
                source={editorCode} readOnly={!writing} onChange={value => {
                if (original) setCatalogDrafts(old => ({ ...old, [original.key]: value }));
                else setDraft(value);
                dispatch({ type: 'pause' });
              }} onRun={() => { if (writing) runCurrent(); }} step={inspecting || writing ? editorStep : undefined}
                previous={(inspecting || writing) && editorMatches ? previous : undefined}
                showHighlights={prefs.views.highlight} follow={prefs.follow} />
            </Suspense>}
            <div className="editor-footer">
              <span>{editorCode.includes('\n') ? editorCode.split('\n').length + ' lines' : '1 line'}</span>
              {writing && <span id="python-editor-shortcuts" className="editor-shortcuts" title="Press Escape then Tab to move focus out of the editor."><kbd>Ctrl</kbd> + <kbd>Space</kbd> for suggestions<span className="sr-only">. Press Escape then Tab to leave the editor.</span></span>}
              <span>{writing ? 'Draft saved on this device' : 'Recorded source'}</span>
            </div>
            {(inspecting || writing) && editorStep?.error && <div className="editor-error" role="status"><CircleAlert /><span>Line {editorStep.l || '—'}{editorStep.syntax?.column ? ', column ' + editorStep.syntax.column : ''} · {editorStep.error}</span></div>}
          </section>
        </Panel>
        <Separator className="splitter vertical-splitter" id="resize-editor" aria-label={writing ? 'Resize editor and console' : 'Resize editor and visualization'} />
        <Panel id="results" className="results-panel" minSize={writing ? '255px' : '330px'}>
          {writing && <WriteConsole pending={pending} pendingMessage={runMessage}
            terminalOutput={terminalMatches ? terminalOutput : ''} prompt={terminalMatches ? terminalPrompt : null}
            error={playback.error || issue?.error || (terminalMatches ? consoleResult?.error : undefined) || (sameSource ? replay?.steps.at(-1)?.error ?? '' : '')}
            output={terminalMatches && consoleResult ? consoleResult.out : sameSource && !issue && !playback.error ? replay?.steps.at(-1)?.out : undefined} />}
          <div className="inspect-results" hidden={!inspecting}>
          <Group className="results-group" id="results-split" orientation="vertical" groupRef={stacked} disabled={mobile || !inspecting || inspectFullscreen} defaultLayout={vertical}
            onLayoutChanged={(layout, meta) => {
              if (mobile || !meta.isUserInteraction) return;
              const open = layout.inspector > 0;
              setPrefs(old => old.inspector === open ? old : { ...old, inspector: open });
              if (open) { setVertical(layout); saveStored(layoutKey + 'vertical', layout); }
            }}>
            <Panel id="visualization" className="visualization-panel" minSize="195px">
              <section className="pane visualization" aria-label="Visualization">
                <div className="pane-header visualization-header">
                  <PlaybackTabs id="inspect-view" view={inspectView} onChange={setInspectView} />
                  <div className="stage-actions">
                    {step?.done && <span className="badge success">Complete</span>}
                    {!inspectFullscreen && replay?.source.key.startsWith('interview:') && <a href="#interview" className="button neutral compact inspect-study-back"
                      onClick={event => { event.preventDefault(); navigate('interview'); }}>Back to study plan</a>}
                    {!inspectFullscreen && step?.done && step.out && <button type="button" className="button neutral compact"
                      onClick={() => inspectMoment(true)}>Open output</button>}
                    {focusedVariable && <button type="button" className="button compact neutral clear-focus" onClick={() => setFocusedVariable('')} aria-label="Clear variable focus"><X />{focusedVariable}</button>}
                    {!prefs.inspector && !mobile && !inspectFullscreen && <button type="button" className="icon-button" title="Show inspector" aria-label="Show inspector" onClick={() => setPrefs(old => ({ ...old, inspector: true }))}><PanelBottomOpen /></button>}
                    {inspectFullscreen && <button type="button" className="button neutral compact fullscreen-step-toggle" aria-pressed={showStepNote}
                      onClick={() => setPrefs(old => ({ ...old, fullscreenSteps: old.fullscreenSteps === false }))}>Step explanation</button>}
                    {inspectFullscreen && <button type="button" className="button neutral compact fullscreen-variable-toggle" aria-label="Show variables" title="Show variables"
                      aria-pressed={showFullscreenVariables} aria-controls={showFullscreenVariables ? 'inspect-fullscreen-variables' : undefined}
                      onClick={() => setPrefs(old => ({ ...old, inspectFullscreenVariables: !old.inspectFullscreenVariables }))}><Variable /><span>Variables</span></button>}
                    {(!mobile || inspectFullscreen) && <button ref={inspectExpand} type="button" className="icon-button inspect-expand"
                      aria-label={inspectFullscreen ? 'Exit full screen' : 'Visualize in full screen'}
                      title={inspectFullscreen ? 'Exit fullscreen (Esc)' : 'Visualize in full screen'}
                      onClick={inspectFullscreen ? exitInspectFullscreen : () => enterInspectFullscreen()}>
                      {inspectFullscreen ? <Minimize /> : <Maximize />}
                    </button>}
                  </div>
                </div>
                {(pending || playback.error) && <div className={'run-message' + (playback.error ? ' error' : '')} role={playback.error ? 'alert' : 'status'}>{runMessage}</div>}
                {draftHasChanges && <div className="run-message replay-version">
                  <span>Viewing last run · draft has changes</span>
                  <button type="button" className="button neutral compact" disabled={pending || !draft.trim()} onClick={runUpdatedDraft}>Run updated draft</button>
                </div>}
                {prefs.views.pattern && replay && !replay.steps[0]?.syntax && <div className="pattern-strip">
                  {replay.watch.topic ? <><span className="pattern-label">{replay.watch.topic.name}</span>
                    <span className="pattern-description">{replay.source.description ?? exampleDescription(replay.source.key) ?? 'Watch highlights the decisions confirmed by this run.'}</span></>
                    : best ? <><span className="pattern-label">{best.n}</span><span className="pattern-description">{best.d}</span>
                    {(best.why.length > 0 || replay.matches.length > 1) && <details className="pattern-details"><summary>Why?</summary><div>
                      {best.why.length > 0 && <p>{best.why.join(' · ')}</p>}
                      {replay.matches.length > 1 && <p>Also looks like {replay.matches.slice(1).map(item => item.n).join(', ')}.</p>}
                    </div></details>}</> : <span className="pattern-description">No strong pattern match. You can still inspect each step.</span>}
                </div>}
                {showStepNote && replay && step && frame && <div className={'step-note' + (step.error || step.exc ? ' error-note' : '')} aria-live={playing ? 'off' : 'polite'}>
                  <div><span className="step-kicker">{step.error ? 'Error' : step.exc ? 'Exception' : step.handled ? 'Handled' : 'Step ' + index}</span>
                    <strong>{narrateStep(replay, index, lines, changes)}</strong>
                    {decision && <span className="step-landmark">{decision.landmark ?? 'Decision'} · {decisionLocation(decision)}</span>}</div>
                  {step.l > 0 && !step.error && !step.exc && !step.done && <span className="next-line">Next line {step.l}</span>}
                  {!inspectFullscreen && changes.length > 0 && <div className="change-list">{changes.map((change, position) => <code key={position}>{change}</code>)}</div>}
                </div>}
                {showFullscreenVariables && <VariableSnapshot key={replay?.id} id="inspect-fullscreen-variables" label="Full screen variables" fullscreen
                  pinned={pinnedVariables} onPin={togglePin}
                  step={step} previous={previous} hiddenVariables={hiddenVariables} onHideVariable={hideVariable} onRestoreVariables={restoreVariables} />}
                {inspectView === 'calls' && <CallTreePanel id="inspect-view" replay={replay} index={index} motion={playback.motion} speed={prefs.speed}
                  fit={inspectTreeFit} onFit={setInspectTreeFit} beat={replay?.watch.beats.find(beat => beat.index === index)} />}
                {inspectView === 'visuals' && !stageVisible && <div className="empty-visual"><LayoutPanelTop /><p>Visualizations are hidden.</p>
                  <button className="button neutral compact" type="button" onClick={() => setPrefs(old => ({ ...old,
                    views: { ...old.views, ...Object.fromEntries(rendererOptions.map(([key]) => [key, true])) },
                  }))}>Show visualizations</button></div>}
                <div className="stage-shell" id="inspect-view-visuals-panel" hidden={!stageVisible || inspectView !== 'visuals'} role="tabpanel" aria-labelledby="inspect-view-visuals">
                  <Stage replay={replay} index={index} views={inspectViews} focus={focusedVariable} speed={prefs.speed} motion={playback.motion}
                    selection={selection}
                    pinned={inspectFullscreen ? pinnedVariables : noPins}
                    visible={inspecting && inspectView === 'visuals' && stageVisible && (!mobile || activeWorkspaceTab === 'visualize')} onInteract={pause} desktop={!mobile} />
                </div>
                {stageVisible && inspectView === 'visuals' && (replay?.watch.scene.kind === 'graph' ?
                  <div className="legend graph-key"><span><i data-key="active" />Current node</span><span><i data-key="visited" />Visited</span></div> :
                  (replay?.watch.scene.kind === 'array' || replay?.watch.scene.kind === 'search') &&
                  <div className="legend"><span><i /> Just changed</span><span><i /> Active index</span><span><i /> Value read</span></div>)}
              </section>
            </Panel>
            <Separator className="splitter horizontal-splitter" id="resize-inspector" aria-label="Resize visualization and inspector" />
            <Panel id="inspector" className="inspector-panel" minSize="112px" collapsible collapsedSize={0} panelRef={inspector}>
              <Inspector key={replay?.id ?? 0} step={step} previous={previous} tab={inspectionTab} setTab={setInspectionTab} showStack={prefs.views.stack}
                hiddenVariables={hiddenVariables} onHideVariable={hideVariable} onRestoreVariables={restoreVariables}
                onClose={() => setPrefs(old => ({ ...old, inspector: false }))} focus={focusedVariable} onFocus={name => {
                  setFocusedVariable(old => old === name ? '' : name);
                  if (mobile) setWorkspaceTab('visualize');
                }} />
            </Panel>
          </Group>
          </div>
        </Panel>
      </Group>
      </div>
      {mobile && inspecting && step?.error && activeWorkspaceTab !== 'code' && <div className="mobile-status" role="status">{step.error}</div>}
      {inspectFullscreen && timeline}
    </main>

    {(watching || mode === 'library' || mode === 'interview') && (pending || playback.error) && <div className={'watch-status' + (playback.error ? ' error' : '')} role={playback.error ? 'alert' : 'status'}>{runMessage}</div>}
    <Watch active={watching} replay={replay} index={index} playing={playing} motion={playback.motion} speed={prefs.speed} allSteps={allWatchSteps}
      onMove={direction => dispatch({ type: 'beat', direction, allSteps: allWatchSteps })} onSeek={index => dispatch({ type: 'seek', index })}
      onPlay={() => dispatch({ type: 'play', watch: true, allSteps: allWatchSteps })} onFullscreen={setImmersed}
      onDetail={allSteps => { pause(); setPrefs(old => ({ ...old, watchSteps: allSteps })); }}
      onSpeed={speed => setPrefs(old => ({ ...old, speed }))} onWrite={openMyCode} onInterview={() => navigate('interview')} onExamples={openExamples}
      onPause={pause} onInspect={inspectMoment}
      desktop={!mobile} showStack={watchStack} showVariables={Boolean(prefs.watchVariables)} selection={selection}
      onSelection={chooseVisuals}
      pinned={pinnedVariables} onPin={togglePin}
      hiddenVariables={hiddenVariables} onHideVariable={hideVariable} onRestoreVariables={restoreVariables}
      onStack={() => setStackView(!watchStack)}
      onVariables={() => setPrefs(old => ({ ...old, watchVariables: !old.watchVariables }))} />
    {!inspectFullscreen && timeline}
    <dialog ref={replaceDialog} className="draft-dialog" onCancel={() => setReplacement(null)} aria-labelledby="replace-title">
      <h2 id="replace-title">Replace your draft?</h2><p>This will replace the Python code saved on this device.</p>
      <div><button className="button neutral" type="button" autoFocus onClick={() => setReplacement(null)}>Keep draft</button>
        <button className="button primary" type="button" onClick={() => { if (replacement !== null) loadDraft(replacement, true); }}>Replace draft</button></div>
    </dialog>
  </div>;
}

const root = createRoot(document.getElementById('root')!);
if (isInterviewLesson()) void loadInterview().catch(() => {}).finally(() => root.render(<App />));
else root.render(<App />);
