import { ThemeButton } from './ThemeButton';
import type { Theme } from './workspace';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, BookOpen, ChartNoAxesColumn, ChevronLeft, ChevronRight, CodeXml, Menu, Pause, Play, RotateCcw, X } from 'lucide-react';
import { AlgorithmMark } from './AlgorithmMark.tsx';
import { demoCode, frames } from './SortPreview.tsx';
import { follow, compiler, examplePath, interview, library, problemPath, roadmap, routeFor, visualizer } from './pages.ts';

const code = demoCode.split('\n');
const last = frames.length - 1;
const featured = [
  ['Binary search', 'Halve the search range'],
  ['BFS with queue', 'Follow the queue through a graph'],
  ['Recursion (Fibonacci)', 'Trace a recursive call tree'],
  ['Grid DP', 'Count paths through a grid'],
] as const;
const practice = [
  ['Two Sum', 'two-sum', 'Easy'],
  ['Number of Islands', 'number-of-islands', 'Medium'],
  ['Binary Tree Level Order Traversal', 'binary-tree-level-order-traversal', 'Medium'],
  ['Trapping Rain Water', 'trapping-rain-water', 'Hard'],
];

function Brand() {
  return <a className="identity" href="/" aria-label="Dryrun home"><img src="/dryrun.svg" width="35" height="35" alt="" />
    <span className="brand-name">dryrun<span>.</span></span></a>;
}

const highlighted = code.map(line => line.trimStart().split(/(\b(?:for|in|if|len|range|print|\d+)\b)/g).map((part, i) =>
  i % 2 ? <span key={i} className={/^\d/.test(part) ? 'number' : /^(for|in|if)$/.test(part) ? 'keyword' : 'builtin'}>{part}</span> : part));

function Demo() {
  const [step, setStep] = useState(2);
  const [playing, setPlaying] = useState(false);
  const [visible, setVisible] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const { values, pair, action } = frames[step];
  const line = step === last ? 7 : action.startsWith('Swap') ? 6 : 5;
  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setPlaying(!motion.matches);
    update();
    motion.addEventListener('change', update);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(panel.current!);
    return () => { observer.disconnect(); motion.removeEventListener('change', update); };
  }, []);
  useEffect(() => {
    if (!playing || !visible) return;
    const timer = setTimeout(() => setStep(step === last ? 0 : step + 1), step === last ? 2900 : 1350);
    return () => clearTimeout(timer);
  }, [playing, step, visible]);
  function seek(position: number) {
    setPlaying(false);
    setStep(position);
  }
  return <section ref={panel} className="landing-demo" aria-label="Interactive bubble sort demo">
    <div className="demo-head">
      <span><CodeXml size={18} />bubble_sort.py</span>
      <span><ChartNoAxesColumn size={18} />Visualization</span>
      <a href={routeFor('watch', 'bubble-demo')}>Open in Dryrun <ArrowUpRight size={16} /></a>
    </div>
    <div className="demo-work">
      <pre aria-label="Python bubble sort code"><code>{highlighted.map((parts, i) =>
        <span className="demo-line" key={i} aria-current={line === i + 1 ? 'step' : undefined}>
          <span aria-hidden="true">{i + 1}</span><span className="demo-indent">{code[i].match(/^ */)?.[0]}</span>{parts}
        </span>)}</code></pre>
      <div className="demo-chart">
        <svg viewBox="0 0 420 205" role="img" aria-label={action + '. Array ' + values.join(', ')}>
          {values.map((value, i) => {
            const h = 16 + value * 14;
            const active = i === pair || i === pair + 1;
            return <g key={value} className="demo-bar" data-active={active} data-done={step === last}
              style={{ transform: 'translate(' + (27 + i * 54) + 'px,167px)' }}>
              <rect y={-h} width="41" height={h} rx="5" />
              <text x="20.5" y="-11">{value}</text>
            </g>;
          })}
          {values.map((_, i) => <text key={i} x={47.5 + i * 54} y="188" className="demo-index">{i}</text>)}
          {pair >= 0 && <path className="demo-pair" style={{ transform: 'translateX(' + (27 + pair * 54) + 'px)' }}
            d="M0 193v5h95v-5" fill="none" stroke="#ffbf83" strokeWidth="2" />}
        </svg>
      </div>
    </div>
    <div className="demo-controls">
      <button type="button" aria-label="Previous step" disabled={!step} onClick={() => seek(step - 1)}><ChevronLeft /></button>
      <button className="demo-play" type="button" aria-label={playing ? 'Pause demo' : step === last ? 'Replay demo' : 'Play demo'}
        onClick={() => { if (!playing && step === last) setStep(0); setPlaying(!playing); }}>
        {playing ? <Pause fill="currentColor" /> : step === last ? <RotateCcw /> : <Play fill="currentColor" />}</button>
      <button type="button" aria-label="Next step" disabled={step === last} onClick={() => seek(step + 1)}><ChevronRight /></button>
      <input type="range" min="0" max={last} value={step} aria-label="Bubble sort step" aria-valuetext={action}
        onChange={e => seek(Number(e.target.value))} />
      <span aria-live={playing ? 'off' : 'polite'}>{action}</span>
    </div>
  </section>;
}

export function Landing({ theme = 'dark', onTheme, onCompiler, onIntent }: {
  theme?: Theme; onTheme?: (theme: Theme) => void; onCompiler?: () => void; onIntent?: () => void;
} = {}) {
  const compilerLink = { href: compiler, onClick: onCompiler && follow(onCompiler), onPointerEnter: onIntent, onFocus: onIntent };
  const [appearance, setAppearance] = useState(theme);
  const [menu, setMenu] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  return <main className="landing">
    <div className="landing-hero">
      <header onKeyDown={event => { if (menu && event.key === 'Escape') { setMenu(false); toggle.current?.focus(); } }}
        onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setMenu(false); }}>
        <Brand />
        <div className="landing-tools">
          <ThemeButton theme={appearance} onChange={value => { setAppearance(value); onTheme?.(value); }} />
          <a className="button" {...compilerLink}>Open compiler <ArrowUpRight /></a>
          <button type="button" ref={toggle} className="icon-button landing-toggle" aria-controls="landing-links"
            aria-label="Menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? <X /> : <Menu />}</button>
        </div>
        <nav id="landing-links" aria-label="Main navigation" data-open={menu} onClick={() => setMenu(false)}>
          <a href={library}>Examples</a>
          <a href={interview}>Top Interview 150</a>
          <a href={roadmap}>DSA roadmap</a>
          <a href="#faq">FAQ</a>
        </nav>
      </header>
      <div className="landing-intro">
        <h1>See Python in motion.</h1>
        <p>Learn data structures and algorithms with Dryrun’s free DSA visualizer. Step through Python code and watch arrays, trees and graphs change.</p>
        <div className="landing-actions">
          <a className="button primary" {...compilerLink}><CodeXml />Start coding</a>
          <a className="button" href={library}><BookOpen />Explore examples</a>
        </div>
      </div>
      <Demo />
    </div>
    <div className="landing-content">
      <section className="landing-examples">
        <div className="landing-section-head">
          <h2>Explore an algorithm</h2>
          <a href={library}>All 18 examples <ArrowRight /></a>
        </div>
        <div className="landing-grid">{featured.map(([name, hint]) =>
          <a href={examplePath(name)} key={name}><AlgorithmMark name={name} />
            <strong>{name === 'Recursion (Fibonacci)' ? 'Fibonacci' : name}</strong>{hint}</a>)}</div>
      </section>
      <section className="landing-practice">
        <div><h2>Practice for interviews</h2>
          <p>Pick a problem, predict the output, then step through the Python solution. Check how much time and memory it needs as the input grows.</p>
          <a href={interview}>Browse all 150 problems <ArrowRight /></a></div>
        <ul>{practice.map(([name, slug, level]) => <li key={slug}><a href={problemPath(slug)}>
          {name}<small data-level={level}>{level}</small><ArrowUpRight /></a></li>)}</ul>
      </section>
      <section id="faq" className="landing-faq">
        <h2>Common questions</h2>
        <div>
          <details><summary>Can I visualize my own Python code?</summary>
            <p>Yes. Paste a short program into the <a {...compilerLink}>free online Python compiler</a> and select Visualize. Step through the lines and inspect variables, or use Watch for a guided replay.</p></details>
          <details><summary>How do I get started with DSA?</summary>
            <p>Try <a href={examplePath('Binary search')}>binary search</a> on a sorted list. Change the target, predict the next midpoint, and replay it. Follow the <a href={roadmap}>Python DSA roadmap</a> for the next topic.</p></details>
          <details><summary>How does a DSA code visualizer work?</summary>
            <p>It connects each line of code to a change in a data structure. In the bubble sort demo above, Python compares 8 and 4. Since 8 is larger, the next line swaps them and the two bars trade places. Try the <a href={visualizer}>binary search walkthrough</a> to see how the search range changes.</p></details>
          <details><summary>Do I need to install Python or sign up?</summary>
            <p>No. Dryrun runs Python in your browser. Your first custom run downloads the Python runtime, and drafts are stored locally in this browser.</p></details>
        </div>
      </section>
      <footer><Brand /><a {...compilerLink}>Python compiler</a><a href={visualizer}>Python visualizer</a><a href={library}>Examples</a><a href={roadmap}>DSA roadmap</a></footer>
    </div>
  </main>;
}
