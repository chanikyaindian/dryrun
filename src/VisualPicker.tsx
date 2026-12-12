import { useEffect, useId, useRef, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import type { SyntaxNode, Tree } from '@lezer/common';

export type VisualSelection = readonly string[] | null;

function variableNames(source: string, tree: Tree): string[] {
  const names = new Set<string>();
  const unpacking = new Set(['TupleExpression', 'ArrayExpression', 'ParenthesizedExpression']);

  function addTarget(node: SyntaxNode) {
    if (node.name === 'VariableName') {
      const name = source.slice(node.from, node.to);
      if (name !== '_' && !name.startsWith('__') && names.size < 100) names.add(name);
    } else if (unpacking.has(node.name)) {
      for (let child = node.firstChild; child; child = child.nextSibling) addTarget(child);
    }
  }

  tree.iterate({
    enter({ name, node }) {
      if (name === 'AssignStatement' || name === 'UpdateStatement' || name === 'NamedExpression') {
        let operator = node.lastChild;
        while (operator && operator.name !== 'AssignOp' && operator.name !== 'UpdateOp') operator = operator.prevSibling;
        for (let child = node.firstChild; operator && child && child.from < operator.from; child = child.nextSibling) {
          addTarget(child);
        }
      } else if (name === 'ParamList') {
        let expectingName = true;
        for (let child = node.firstChild; child; child = child.nextSibling) {
          if (child.name === ',') expectingName = true;
          if (expectingName && child.name === 'VariableName') {
            addTarget(child);
            expectingName = false;
          }
        }
      } else if (name === 'for') {
        for (let child = node.nextSibling; child && child.name !== 'in'; child = child.nextSibling) addTarget(child);
      } else if (name === 'as' && ['WithStatement', 'TryStatement', 'AsPattern'].includes(node.parent?.name ?? '')) {
        if (node.nextSibling) addTarget(node.nextSibling);
      } else if (name === 'CapturePattern' && node.firstChild) {
        addTarget(node.firstChild);
      }
    },
  });
  return [...names];
}

export function VisualPicker({ source, selection, onChange, dismissOnOutside = false }: {
  source: string; selection: VisualSelection; onChange: (selection: VisualSelection) => void; dismissOnOutside?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [names, setNames] = useState<string[]>([]);
  const [manual, setManual] = useState('');
  const id = useId();
  const details = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (!open || !dismissOnOutside) return;
    const dismiss = (event: PointerEvent) => {
      if (details.current && !event.composedPath().includes(details.current)) details.current.open = false;
    };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [open, dismissOnOutside]);
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void import('@codemirror/lang-python').then(({ pythonLanguage }) => {
      if (cancelled) return;
      setNames(variableNames(source, pythonLanguage.parser.parse(source.slice(0, 131072))));
    }).catch(() => { if (!cancelled) setNames([]); });
    return () => { cancelled = true; };
  }, [open, source]);
  const options = [...new Set([...names, ...(selection ?? [])])];

  return <details ref={details} className="visual-picker" onToggle={event => setOpen(event.currentTarget.open)} onKeyDown={event => {
    if (!dismissOnOutside || !open || event.key !== 'Escape') return;
    event.stopPropagation();
    event.currentTarget.open = false;
    event.currentTarget.querySelector('summary')?.focus();
  }}>
    <summary aria-label="Choose what to visualize" title="Choose what to visualize" data-manual={selection !== null}>
      <SlidersHorizontal size={16} aria-hidden="true" /><span className="picker-label">Choose what to visualize</span> <span>{selection === null ? 'Automatic' : selection.length + ' selected'}</span></summary>
    {open && <div className="visual-picker-content">
      <label><input type="checkbox" checked={selection === null} onChange={event => onChange(event.target.checked ? null : [])} />Choose automatically</label>
      <div className="visual-picker-names" role="group" aria-label="Variables in your code">
        {options.length === 0 && <p className="visual-picker-empty">Variables appear here as you define them.</p>}
        {options.map(name => <label key={name}>
          <input type="checkbox" checked={selection?.includes(name) ?? false} onChange={event => onChange(event.target.checked
            ? [...(selection ?? []), name] : selection && selection.length > 1 ? selection.filter(item => item !== name) : null)} /><code>{name}</code>
        </label>)}
      </div>
      <form className="visual-picker-manual" onSubmit={event => {
        event.preventDefault();
        const added = manual.split(/[,\s]+/u).filter(name => /^[_\p{ID_Start}][\p{ID_Continue}]*$/u.test(name));
        if (added.length) { onChange([...new Set([...(selection ?? []), ...added])]); setManual(''); }
      }}>
        <label htmlFor={id}>Add by name</label>
        <input id={id} type="text" maxLength={500} value={manual} onChange={event => setManual(event.target.value)} placeholder="e.g. nums, left" />
        <button className="button neutral compact" type="submit" disabled={!manual.trim()}>Add</button>
      </form>
    </div>}
  </details>;
}
