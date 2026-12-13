import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Check, CodeXml, Copy, Download, Minus, Plus, Search } from 'lucide-react';
import { EditorState, StateEffect, StateField } from '@codemirror/state';
import { Decoration, EditorView, drawSelection, highlightActiveLineGutter, keymap, lineNumbers, placeholder, type DecorationSet } from '@codemirror/view';
import { foldGutter, foldKeymap, HighlightStyle, indentOnInput, indentUnit, bracketMatching, syntaxHighlighting } from '@codemirror/language';
import { tags } from '@lezer/highlight';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { acceptCompletion, autocompletion, closeBrackets, closeBracketsKeymap } from '@codemirror/autocomplete';
import { openSearchPanel, searchKeymap } from '@codemirror/search';
import { python } from '@codemirror/lang-python';
import { setDiagnostics, type Diagnostic } from '@codemirror/lint';
import { readStored, saveStored, currentLine, type Step } from './workspace';
import { pythonCompletions } from './pythonCompletions';

type Highlight = { line?: number; error: boolean };
const setHighlight = StateEffect.define<Highlight>();
const decorations = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(value, transaction) {
    for (const effect of transaction.effects) {
      if (!effect.is(setHighlight)) continue;
      const { line, error } = effect.value;
      if (!line || line > transaction.state.doc.lines) return Decoration.none;
      const mark = Decoration.line({ class: error ? 'cm-error-line' : 'cm-current-step' });
      return Decoration.set([mark.range(transaction.state.doc.line(line).from)]);
    }
    return value.map(transaction.changes);
  },
  provide: field => EditorView.decorations.from(field),
});
const theme = EditorView.theme({
  '&': { height: '100%', fontSize: 'inherit', background: 'var(--editor)', color: '#e5eaff' },
  '.cm-scroller': { fontFamily: 'var(--mono)', lineHeight: '1.72', overflow: 'auto' },
  '.cm-content': { padding: '17px 0', caretColor: '#eff2ff' },
  '.cm-line': { paddingLeft: '12px' },
  '.cm-gutters': { background: 'var(--editor)', color: '#9ba8d4', border: '0' },
  '.cm-lineNumbers .cm-gutterElement': { padding: '0 8px 0 11px' },
  '.cm-activeLineGutter': { background: '#27345f', color: '#e5eaff' },
  '.cm-current-step': { background: '#b5a2ff30', boxShadow: 'inset 3px 0 #bbacff' },
  '.cm-error-line': { background: '#512d4b', boxShadow: 'inset 2px 0 #ff9cb4' },
  '.cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection': { background: '#394c8d' },
  '.cm-panel': { background: '#27345f', color: '#e5eaff' },
  '.cm-panel input, .cm-panel button': { color: '#e5eaff', background: 'var(--editor)' },
  '.cm-tooltip.cm-tooltip-autocomplete': { background: '#1d274a', border: '1px solid #526398', borderRadius: '8px', boxShadow: '0 8px 24px #080e2b66' },
  '.cm-tooltip-autocomplete > ul': { fontFamily: 'var(--mono)', padding: '4px', maxWidth: 'min(34ch, 75vw)' },
  '.cm-tooltip-autocomplete > ul > li': { padding: '5px 8px', borderRadius: '4px' },
  '.cm-tooltip-autocomplete > ul > li[aria-selected]': { background: '#384d90', color: '#fff' },
  '.cm-completionDetail': { color: '#becafa', fontStyle: 'normal', fontSize: '11px' },
}, { dark: true });
const sizeKey = 'dryrun.editor.fontSize';
const syntax = HighlightStyle.define([
  { tag: [tags.keyword, tags.operatorKeyword], color: '#beb5ff' },
  { tag: [tags.number, tags.bool, tags.null], color: '#ffe0a1' },
  { tag: [tags.string, tags.special(tags.string)], color: '#85e0c3' },
  { tag: tags.comment, color: '#a7b1d6', fontStyle: 'italic' },
  { tag: [tags.function(tags.variableName), tags.definition(tags.variableName), tags.typeName], color: '#a4c7ff' },
  { tag: tags.operator, color: '#e6c2ff' },
]);

type Props = {
  title: string; source: string; readOnly: boolean; onChange: (value: string) => void; onRun: () => void;
  step?: Step; previous?: Step;
};

export function PythonEditor(props: Props) {
  const host = useRef<HTMLDivElement>(null);
  const editor = useRef<EditorView | null>(null);
  const hasDiagnostics = useRef(false);
  const [size, setSize] = useState(() => {
    const saved = readStored<number>(sizeKey, 14);
    return Number.isInteger(saved) && saved >= 11 && saved <= 26 ? saved : 14;
  });
  const [feedback, setFeedback] = useState('');
  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(''), 1800);
    return () => clearTimeout(timer);
  }, [feedback]);
  const latest = useRef(props);
  latest.current = props;

  useLayoutEffect(() => {
    const readOnly = latest.current.readOnly;
    const view = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: latest.current.source,
        extensions: [
          theme, decorations, python(), lineNumbers(),
          history(), drawSelection(), bracketMatching(),
          indentOnInput(), syntaxHighlighting(syntax),
          EditorState.tabSize.of(4), indentUnit.of('    '), EditorState.readOnly.of(readOnly),
          EditorView.editable.of(!readOnly), placeholder('Paste or type Python code here…'),
          ...(readOnly ? [EditorView.lineWrapping] : [
            foldGutter(), keymap.of(foldKeymap),
            highlightActiveLineGutter(), closeBrackets(),
            autocompletion({ maxRenderedOptions: 8, override: pythonCompletions }),
            keymap.of([...closeBracketsKeymap, { key: 'Tab', run: acceptCompletion }, indentWithTab]),
          ]),
          EditorView.contentAttributes.of({ 'aria-label': 'Python code', spellcheck: 'false', autocapitalize: 'off',
            ...(readOnly ? { tabindex: '0', 'aria-readonly': 'true' } : { 'aria-describedby': 'python-editor-shortcuts' }) }),
          keymap.of([{ key: 'Mod-Enter', run: () => { latest.current.onRun(); return true; } },
            ...defaultKeymap, ...historyKeymap, ...searchKeymap]),
          EditorView.updateListener.of(update => {
            if (update.docChanged) latest.current.onChange(update.state.doc.toString());
          }),
        ],
      }),
    });
    editor.current = view;
    return () => { view.destroy(); editor.current = null; };
  }, []);

  useEffect(() => {
    const view = editor.current;
    if (!view) return;
    const { step, previous } = props;
    const line = currentLine(step, previous);
    view.dispatch({ effects: setHighlight.of({ line, error: Boolean(step?.error || step?.exc) }) });

    const diagnostics: Diagnostic[] = [];
    if (step?.error && step.l && step.l <= view.state.doc.lines) {
      const line = view.state.doc.line(step.l);
      const from = Math.min(line.to, line.from + Math.max(0, (step.syntax?.column ?? 1) - 1));
      const endLine = view.state.doc.line(Math.max(line.number, Math.min(step.syntax?.endLine || line.number, view.state.doc.lines)));
      const to = step.syntax ? Math.min(endLine.to, endLine.from + Math.max(0, (step.syntax.endColumn ?? 1) - 1)) : line.to;
      diagnostics.push({ from, to: Math.max(from, to), severity: 'error', message: step.error });
    }
    if (diagnostics.length || hasDiagnostics.current) view.dispatch(setDiagnostics(view.state, diagnostics));
    hasDiagnostics.current = Boolean(diagnostics.length);

    if (line && line <= view.state.doc.lines) {
      view.dispatch({ effects: EditorView.scrollIntoView(view.state.doc.line(line).from, { y: 'nearest', yMargin: 22 }) });
    }
  }, [props.step, props.previous]);

  useLayoutEffect(() => {
    editor.current?.requestMeasure();
    saveStored(sizeKey, size);
  }, [size]);

  async function copy() {
    try { await navigator.clipboard.writeText(props.source); setFeedback('Copied'); }
    catch { setFeedback('Copy failed'); }
  }
  function download() {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([props.source], { type: 'text/plain;charset=utf-8' }));
    link.download = props.title === 'main.py' ? props.title : props.title.replace(/[^a-z0-9]+/gi, '_').toLowerCase() + '.py';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  return <>
    {!props.readOnly && <div className="pane-header editor-heading">
      <div className="pane-title"><CodeXml /><h2 tabIndex={-1} title={props.title}>{props.title}</h2></div>
      <div className="editor-tools" role="group" aria-label="Editor tools">
        <span className="editor-language">Python 3.13</span>
        <div className="editor-size" role="group" aria-label="Editor font size">
          <button type="button" title="Decrease font size" aria-label="Decrease font size" disabled={size <= 11} onClick={() => setSize(size - 1)}><Minus /></button>
          <button type="button" title="Reset font size" aria-label={'Reset font size, currently ' + size + ' pixels'} onClick={() => setSize(14)}>{size}</button>
          <button type="button" title="Increase font size" aria-label="Increase font size" disabled={size >= 26} onClick={() => setSize(size + 1)}><Plus /></button>
        </div>
        <button type="button" className="icon-button" title="Find and replace (Ctrl or Cmd + F)" aria-label="Find and replace"
          onClick={() => { if (editor.current) openSearchPanel(editor.current); }}><Search /></button>
        <button type="button" className="icon-button" title="Copy Python code" aria-label="Copy Python code" disabled={!props.source} onClick={copy}>
          {feedback === 'Copied' ? <Check /> : <Copy />}</button>
        <button type="button" className="icon-button" title="Download Python file" aria-label="Download Python file" disabled={!props.source} onClick={download}><Download /></button>
        <span className="editor-feedback" role="status">{feedback}</span>
      </div>
    </div>}
    <div className="python-editor" ref={host} style={{ fontSize: size }} />
  </>;
}
