import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowUpRight, CodeXml, LayoutGrid, List, Play, Search, X } from 'lucide-react';
import { HomeStudy } from './Study';
import { AlgorithmMark } from './AlgorithmMark';
import { SortPreview } from './SortPreview';
import { readStored, saveStored } from './workspace';
import { SAMPLES } from '../js/samples.js';

import { roadmap, topics, examplePath, follow, type ExampleName } from './pages';
export type { ExampleName } from './pages';
type Group = typeof topics[number][1];
const groups = [...new Set(topics.map(([, group]) => group))];
export const exampleNames = Object.keys(SAMPLES) as ExampleName[];
export const exampleDescription = (name: string) => topics.find(([key]) => key === name)?.[2];


const palette: Record<Group, string> = {
  Arrays: 'violet', Search: 'teal', 'Graphs and trees': 'blue', Recursion: 'orange',
  Collections: 'pink', Backtracking: 'teal', 'Dynamic programming': 'orange',
};
const order: ExampleName[] = ['Bubble sort', 'Binary search', 'Recursion (Fibonacci)', 'Binary search tree', 'Monotonic stack', 'Sliding window'];
const ordered = [...order.map(key => topics.find(([name]) => name === key)!), ...topics.filter(([name]) => !order.includes(name))];
const viewKey = 'dryrun.library.list';

type LibraryProps = {
  active: boolean;
  onExample: (name: ExampleName) => void;
  onWrite: () => void;
  onDemo: () => void;
};
export const Library = memo(function Library({ active, onExample, onWrite, onDemo }: LibraryProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Group | 'All'>('All');
  const [list, setList] = useState(() => readStored<boolean>(viewKey, false) === true);
  const search = useRef<HTMLInputElement>(null);
  const page = useRef<HTMLElement>(null);
  const saved = useRef(0);
  const clearQuery = () => { setQuery(''); search.current?.focus(); };
  const result = ordered.filter(([name, group, summary]) =>
    (filter === 'All' || group === filter) && (name + ' ' + group + ' ' + summary).toLowerCase().includes(query.trim().toLowerCase()));
  useLayoutEffect(() => {
    if (active && page.current) page.current.scrollTop = saved.current;
  }, [active]);
  useEffect(() => saveStored(viewKey, list), [list]);
  useEffect(() => {
    if (!active) return;
    const shortcut = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.altKey || event.ctrlKey || event.metaKey || event.target instanceof HTMLInputElement ||
          document.querySelector('dialog[open]')) return;
      event.preventDefault();
      search.current?.focus();
      search.current?.select();
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, [active]);
  // Retain the user's filters and position without rebuilding the grid on each playback tick.
  if (!active) return null;
  return <main className="library-page" ref={page} onScroll={e => { saved.current = e.currentTarget.scrollTop; }}
    aria-labelledby="library-title" tabIndex={-1}>
    <section className="library-intro">
      <div className="library-lead">
        <h1 id="library-title" tabIndex={-1}>Learn DSA with Python.</h1>
        <p>Run Python online. Watch arrays, graphs and trees change line by line with the DSA visualizer.</p>
        <div className="library-start">
          <a className="button primary" href="/python-compiler/" onClick={follow(onWrite)}><CodeXml />Write Python</a>
          <button className="button neutral" type="button" onClick={onDemo}><Play fill="currentColor" />Watch demo</button>
          <a href={roadmap} className="roadmap-link">Study path</a>
        </div>
      </div>
      <SortPreview active={active} onOpen={() => onExample('Bubble sort')} />
    </section>
    <section className="library-examples" id="library-examples" tabIndex={-1} aria-labelledby="examples-title">
      <div className="catalog-heading">
        <h2 id="examples-title">Example library</h2>
        <span className="catalog-total" role="status">{result.length}<span className="sr-only">{result.length === 1 ? ' example' : ' examples'}</span></span>
        <div className="catalog-search"><Search size={17} aria-hidden="true" />
          <input ref={search} aria-label="Filter examples" type="search" value={query} onChange={event => setQuery(event.target.value)}
            onKeyDown={event => {
              if (event.key === 'Enter' && result.length === 1 && !event.nativeEvent.isComposing) onExample(result[0][0]);
              if (event.key === 'Escape') clearQuery();
            }} aria-keyshortcuts="/" placeholder="Search examples…" />
          {query ? <button type="button" className="catalog-clear" aria-label="Clear example search" onClick={clearQuery}><X size={15} /></button> : <kbd>/</kbd>}
        </div>
        <div className="catalog-switch" role="group" aria-label="Library layout">
          <button type="button" title="Grid view" aria-label="Grid view" aria-pressed={!list} onClick={() => setList(false)}><LayoutGrid /></button>
          <button type="button" title="List view" aria-label="List view" aria-pressed={list} onClick={() => setList(true)}><List /></button>
        </div>
      </div>
      <div className="catalog-filters" role="group" aria-label="Filter by topic">
        {(['All', ...groups] as const).map(group => <button type="button" key={group} aria-pressed={filter === group} onClick={() => setFilter(group)}>{group}</button>)}
      </div>
      {result.length ? <div className="catalog-grid" data-list={list}>{result.map(([name, group, summary]) =>
        <a href={examplePath(name)} key={name} className="catalog-card" aria-label={name} aria-description={summary + ' Open in the Python editor.'}
          data-tone={name === 'Sliding window' ? 'teal' : palette[group]} onClick={follow(() => onExample(name))}>
          <span className="catalog-card-type">{group}</span>
          <strong>{name === 'Recursion (Fibonacci)' ? 'Fibonacci' : name.replace(/ \((backtracking|dict)\)$/i, '')}</strong>
          <span className="catalog-card-summary">{summary}</span>
          <AlgorithmMark name={name} />
          <ArrowUpRight className="catalog-arrow" size={17} />
        </a>)}</div> : <div className="catalog-empty"><p>No examples match those filters.</p>
        <div className="catalog-recovery">
          <button type="button" className="button neutral" onClick={() => { clearQuery(); setFilter('All'); }}>Clear filters</button>
          <button type="button" className="button primary" onClick={onWrite}>Use custom code</button>
        </div></div>}
    </section>
    {!query && filter === 'All' && <HomeStudy />}
  </main>;
});
