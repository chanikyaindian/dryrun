import { useState } from 'react';
import { ChevronRight, Copy, ListTree, PanelBottomClose, Terminal, Variable, X } from 'lucide-react';
import { rp } from '../js/views/basic.js';
import type { Step } from './workspace';

export type InspectionTab = 'variables' | 'stack' | 'output';
const tabs = [['variables', 'Variables', Variable], ['stack', 'Call stack', ListTree], ['output', 'Output', Terminal]] as const;

export function frameVariables(step?: Step, previous?: Step, scope: number | null = null) {
  const index = Math.min(scope ?? Infinity, (step?.F.length ?? 1) - 1);
  const frame = step?.F[index];
  const prior = previous?.F[index]?.n === frame?.n ? previous?.F[index] : undefined;
  return Object.entries(frame?.v ?? {}).filter(([, value]) => !(value && typeof value === 'object' && value.f)).map(([name, value]) => {
    const shown = rp(step!.H, value);
    const before = previous && prior && Object.hasOwn(prior.v, name) ? rp(previous.H, prior.v[name]) : undefined;
    return { name, value, shown, before, changed: Boolean(previous && before !== shown) };
  });
}

type Variable = ReturnType<typeof frameVariables>[number];

export function ValueChange({ before, shown, changed }: Pick<Variable, 'before' | 'shown' | 'changed'>) {
  return <code className="value-change">{changed && <span title={before}>{before === undefined ? 'New' : before + ' →'}</span>} {shown}</code>;
}

export function useVisibleValues(all: Variable[]) {
  const [changesOnly, setChangesOnly] = useState(false);
  const changes = all.filter(item => item.changed);
  const filter = <button type="button" className="variable-filter" aria-pressed={changesOnly}
    onClick={() => setChangesOnly(value => !value)}>Changes only ({changes.length})</button>;
  return { filter, changesOnly, values: changesOnly ? changes : all };
}

export type VariableVisibility = {
  hiddenVariables: ReadonlySet<string>; onHideVariable: (name: string) => void; onRestoreVariables: () => void;
};

export function HideVariableButton({ name, onHide }: { name: string; onHide: (name: string) => void }) {
  return <button type="button" className="variable-hide" aria-label={`Hide variable ${name}`}
    title={`Hide variable ${name}`} onClick={event => {
      const row = event.currentTarget.closest('.variable-row, dl > div');
      const next = row?.nextElementSibling ?? row?.previousElementSibling;
      const container = event.currentTarget.closest('.inspector-body, .variable-snapshot');
      const removeNext = next?.querySelector<HTMLButtonElement>('.variable-hide');
      (removeNext ?? container?.querySelector<HTMLButtonElement>('.variable-restore') ?? (container as HTMLElement | null))?.focus();
      onHide(name);
    }}><X size={14} /></button>;
}

type Props = VariableVisibility & {
  step?: Step; previous?: Step; tab: InspectionTab; setTab: (tab: InspectionTab) => void; onClose: () => void;
  focus: string; onFocus: (name: string) => void; showStack: boolean;
};
export function Inspector({ step, previous, tab: selected, setTab, onClose, focus, onFocus, showStack, hiddenVariables, onHideVariable, onRestoreVariables }: Props) {
  const visibleTabs = showStack ? tabs : tabs.filter(([key]) => key !== 'stack');
  const tab = !showStack && selected === 'stack' ? 'variables' : selected;
  const [scope, setScope] = useState<number | null>(null);
  const [copyStatus, setCopyStatus] = useState('');
  const currentScope = scope !== null && scope < (step?.F.length ?? 0) ? scope : null;
  const all = tab === 'variables' ? frameVariables(step, previous, currentScope).filter(({ name }) => !hiddenVariables.has(name)) : [];

  const { values: variables, filter, changesOnly } = useVisibleValues(all);
  return <section className="pane inspector" id="inspector-region" aria-label="Inspector">
    <div className="pane-header inspector-header">
      <div className="inspector-tabs" role="tablist" aria-label="Inspector sections">
        {visibleTabs.map(([key, label, Icon], index) => <button key={key} type="button" id={'inspect-tab-' + key} role="tab" aria-selected={tab === key}
          aria-controls={'inspect-' + key} tabIndex={tab === key ? 0 : -1} onClick={() => setTab(key)}
          onKeyDown={event => {
            const next = event.key === 'ArrowRight' ? (index + 1) % visibleTabs.length
              : event.key === 'ArrowLeft' ? (index + visibleTabs.length - 1) % visibleTabs.length
              : event.key === 'Home' ? 0 : event.key === 'End' ? visibleTabs.length - 1 : -1;
            if (next === -1) return;
            event.preventDefault();
            event.stopPropagation();
            setTab(visibleTabs[next][0]);
            document.getElementById('inspect-tab-' + visibleTabs[next][0])?.focus();
          }}><Icon />{label}{key === 'stack' && (step?.F.length ?? 0) > 1 && <span className="badge">{step!.F.length}</span>}</button>)}
      </div>
      <button className="icon-button hide-inspector" type="button" title="Hide inspector" aria-label="Hide inspector" onClick={onClose}><PanelBottomClose /></button>
    </div>
    <div className="inspector-body" role="tabpanel" tabIndex={0} id={'inspect-' + tab} aria-labelledby={'inspect-tab-' + tab}>
      {tab === 'variables' && <>
        {step && step.F.length > 1 && <label className="scope-control">Scope<select value={currentScope ?? 'current'} onChange={event => setScope(event.target.value === 'current' ? null : Number(event.target.value))}>
          <option value="current">Current frame</option>
          {step.F.map((item, index) => <option value={index} key={index}>{item.n === '<module>' ? 'Main program' : item.n + ' · frame ' + (index + 1)}</option>)}
        </select></label>}
        {filter}
        {hiddenVariables.size > 0 && <button type="button" className="variable-restore" onClick={onRestoreVariables}>Restore hidden</button>}
        {!variables.length && <p className="pane-empty">{changesOnly ? 'No visible changes this step.' : hiddenVariables.size ? 'No visible variables in this frame.' : 'Variables appear as the code runs.'}</p>}
        {variables.length > 0 && <div className="variable-head" aria-hidden="true"><span>Name</span><span>Value</span></div>}
        <div className="variable-grid">{variables.map(({ name, value, shown, before, changed }) => {
          const bitValue = typeof value === 'number' && Number.isSafeInteger(value) ||
            value && typeof value === 'object' && /^-?\d+$/.test(value.p ?? '');
          const visual = Boolean(typeof value === 'string' && value.length > 1 && value.length <= 80 ||
            bitValue && /mask|flags|^bits$|^bitset$/i.test(name) ||
            value && typeof value === 'object' && value.r);
          return <div key={name} className="variable-row"><button type="button" className="variable" disabled={!visual} aria-pressed={visual ? focus === name : undefined}
            title={shown} onClick={() => onFocus(name)}>
            <span className="variable-name">{changed && <i className="change-dot" aria-label="Changed" />}{name}</span>
            <ValueChange before={before} shown={shown} changed={changed} />{visual && <ChevronRight />}
          </button><HideVariableButton name={name} onHide={onHideVariable} /></div>;
        })}</div>
      </>}
      {tab === 'stack' && (step ? <ol className="stack-frames">
        {step.F.map((item, index) => ({ item, index })).reverse().map(({ item, index }) =>
          <li key={index}><button className="stack-frame" type="button" onClick={() => { setScope(index); setTab('variables'); }}>
            <code>{item.n === '<module>' ? 'Main program' : item.n + '(' + item.a.map(name => rp(step.H, item.v[name])).join(', ') + ')'}</code>
            {index === step.F.length - 1 && <span className="badge">Active</span>}
          </button></li>)}
      </ol> : <p className="pane-empty">Run code to see its call stack.</p>)}
      {tab === 'output' && <>
        {step?.out ? <div className="output-block"><pre>{step.out}</pre><button className="icon-button" type="button" aria-label="Copy output" title="Copy output"
          onClick={async () => { try { await navigator.clipboard.writeText(step.out); setCopyStatus('Output copied.'); } catch { setCopyStatus('Could not copy output.'); } }}><Copy /></button></div> :
          <p className="pane-empty">Printed output appears here.</p>}
        <span role="status" className="output-feedback">{step?.out ? copyStatus : ''}</span>
      </>}
    </div>
  </section>;
}
