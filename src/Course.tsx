import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, BookOpen, Check, CheckCircle2, ChevronDown, CodeXml, ExternalLink, Lightbulb, Terminal } from 'lucide-react';
import { applyTheme, ThemeButton } from './ThemeButton';
import { loadPreferences, preferencesKey, readStored, saveStored } from './workspace';
import { compiler, examplePath, interview, problemPath, roadmap, routeFor, topics } from './pages.ts';
import { foundations, patterns, type Example, type Pattern } from './courseData.ts';
import { coursePages, practiceProblem } from './curriculum.ts';
import { CourseDiagram } from './CourseDiagram';

const chapters = [{ path: roadmap, heading: 'Python foundations' }, ...coursePages];
const progressKey = 'dryrun.patterns.v1';

function readProgress() {
  const stored = readStored<unknown>(progressKey, []);
  return Array.isArray(stored) ? stored.filter((id): id is string => typeof id === 'string') : [];
}

function Outline({ index, done }: { index: number; done: string[] }) {
  const count = chapters.filter(c => done.includes(c.path)).length;
  return <nav className="map-outline" aria-label="DSA chapters">
    <div className="map-meter">
      <div><strong>Course outline</strong><span>{count} / {chapters.length}</span></div>
      <progress max={chapters.length} value={count} aria-label="Chapters completed" />
    </div>
    {chapters.map(({ path, heading }, n) =>
      <a key={path} href={path} aria-current={index === n ? 'page' : undefined}>
        <span>{done.includes(path) ? <CheckCircle2 size={16} aria-label="Completed" /> : n || <BookOpen size={16}/>}</span>
        {heading}
      </a>)}
  </nav>;
}

function CodeLine({ line }: { line: string }) {
  return <>{line.split(/("[^"]*"|#.*|\b(?:for|if|elif|else|while|in|def|return|True|False|None|and|or|not|is|break|continue|import|from|class|assert|lambda|print|range|len|min|max|sum|enumerate|sorted|[0-9]+)\b)/g)
    .map((token, i) => i % 2 ? <span key={i} className={/^\d/.test(token) ? 'number' : /^"/.test(token) ? 'string' : 'keyword'}>{token}</span> : token)}</>;
}

// Render the entire snippet in the HTML. Only the compiler route loads an editable copy.
function Snippet({ item }: { item: Example }) {
  return <div className="map-example">
    <div className="map-file"><span><CodeXml size={16} /> Python</span>
      <a href={routeFor('write', 'course:' + item.id)} aria-label={'Open ' + item.title + ' in compiler'}>Open in compiler <ArrowUpRight size={16}/></a>
    </div>
    <pre><code>{item.code.split('\n').map((line, i) => <span key={i}><CodeLine line={line}/>{'\n'}</span>)}</code></pre>
    <div className="map-output"><span>Output</span><samp>{item.output}</samp></div>
  </div>;
}

function Foundations() {
  return <>
    <div className="map-context">Before the patterns</div>
    <h1>Python foundations</h1>
    <p className="map-intro">A game needs a way to store scores and a way to find the winner. A data structure organizes those scores. An algorithm gives you the steps to find the winner. Together they’re called DSA.</p>
    <p>Start at the top if Python is new to you. For each example, predict the output, follow the code and compare your answer. Open the example in the compiler to change the input or visualize each line.</p>
    <nav className="map-contents" aria-label="Python foundation topics">
      {['Language basics', 'Working with data', 'Preparing for DSA'].map((group,i) => <div key={group}>
        <strong>{group}</strong>
        {foundations.slice(i * 5, i * 5 + 5).map(topic => <a href={'#' + topic.id} key={topic.id}>{topic.title}</a>)}
      </div>)}
    </nav>
    {foundations.map((topic, i) => <section key={topic.id} id={topic.id} className="map-topic">
      <h2><span>{i + 1}.</span> {topic.title}</h2>
      <p>{topic.concept}</p>
      <p>{topic.task}</p>
      <CourseDiagram item={topic}/>
      <Snippet item={topic}/>
      <p className="map-takeaway"><Lightbulb size={18}/>{topic.takeaway}</p>
      <a className="map-back" href="#lesson"><ArrowUp size={14}/>Back to topics</a>
    </section>)}
    <section className="map-topic">
      <h2>Ready for the first pattern?</h2>
      <p>Try this without looking at the answer. Given the scores [4, 2, 4, 7], count how often each score occurs. What should the result be for an empty list?</p>
      <details><summary>Check your reasoning <ChevronDown size={16}/></summary>
        <p>Use a dictionary keyed by score. Each new score starts at zero before you add one. The result is <code>{'{4: 2, 2: 1, 7: 1}'}</code>. With no scores, the loop never runs and the dictionary stays empty.</p>
      </details>
      <details><summary>Python operation costs <ChevronDown size={16}/></summary>
        <table><thead><tr><th>Operation</th><th>Time for n items</th></tr></thead>
          <tbody>{[['items[i]', 'O(1)'],['items.append(x)', 'O(1) amortized'],['items.pop(0)', 'O(n)'],['deque.popleft()', 'O(1)'],['x in a_set', 'O(1) average'],['sorted(items)', 'O(n log n) worst case'],['heapq.heappop(h)', 'O(log n)']].map(([name,cost]) =>
            <tr key={name}><td><code>{name}</code></td><td>{cost}</td></tr>)}</tbody></table>
        <p>Amortized time spreads occasional expensive operations over a sequence. For example, a list may need to expand its storage during an append.</p>
      </details>
      <details><summary>More visual examples <ChevronDown size={16}/></summary>
        <div className="map-examples">{topics.map(([name]) => <a key={name} href={examplePath(name)}>{name}</a>)}</div>
      </details>
    </section>
  </>;
}

function PatternLesson({ pattern, number, done, toggle }: {
  pattern: Pattern; number: number; done: string[]; toggle: (key: string) => void;
}) {
  const [header, ...steps] = pattern.trace;
  return <>
    <div className="map-context">Pattern {number} of {patterns.length}</div>
    <h1>{pattern.title}</h1>
    <p className="map-intro">{pattern.signal}</p>
    <div className="map-use"><Lightbulb size={19}/><div><strong>When to use it</strong>{pattern.use}</div></div>
    <h2>See it in action</h2>
    <p>{pattern.demo}</p>
    <CourseDiagram key={pattern.id} item={pattern}/>
    <h2>Example question</h2>
    <p>{pattern.problem}</p>
    <Snippet item={pattern}/>
    <h2>How the code works</h2>
    <ol className="map-explanation">
      {pattern.explanation.map(line => <li key={line}>{line}</li>)}
    </ol>
    <details>
      <summary>Trace the example <ChevronDown size={16}/></summary>
      <table><thead><tr>{header.map(title => <th scope="col" key={title}>{title}</th>)}</tr></thead>
        <tbody>{steps.map((row,i) => <tr key={i}>{row.map((value,j) => <td key={j}>{value}</td>)}</tr>)}</tbody>
      </table>
    </details>
    <h2>Time and space complexity</h2>
    <div className="map-cost"><span>Time <code>{pattern.time}</code></span><span>Extra space <code>{pattern.space}</code></span></div>
    <p>{pattern.reasoning}</p>
    <section className="map-topic">
      <div className="map-section-line"><h2>Practice this pattern</h2><a href={interview}>Top Interview 150</a></div>
      <p>Try the problem on LeetCode with <ExternalLink size={14} aria-label="the external link"/>. Open its title for the Dryrun walkthrough. Check it off when you can explain your approach.</p>
      <ul className="map-problems">
        {pattern.practice.map(([id, hint]) => {
          const { slug, title, difficulty } = practiceProblem(id);
          const key = pattern.id + '/' + id;
          return <li key={id}>
            <input type="checkbox" aria-label={'Solved ' + title} checked={done.includes(key)} onChange={() => toggle(key)} />
            <div><a href={problemPath(slug)}>{title}</a><small>{hint}</small></div>
            <span data-level={difficulty}>{difficulty}</span>
            <a className="map-external" aria-label={'Open ' + title + ' on LeetCode'} title={'LeetCode #' + id}
              href={'https://leetcode.com/problems/' + slug + '/'} target="_blank" rel="noopener noreferrer"><ExternalLink size={15}/></a>
          </li>;
        })}
      </ul>
    </section>
  </>;
}

export function Course({ path }: { path: string }) {
  const index = Math.max(0, chapters.findIndex(c => c.path === path));
  const [theme, changeTheme] = useState(() => loadPreferences().theme);
  const [done, setDone] = useState<string[]>([]);
  useEffect(() => {
    function refresh() { setDone(readProgress()); }
    refresh();
    window.addEventListener('pageshow', refresh);
    window.addEventListener('storage', refresh);
    const hash = location.hash.slice(1);
    if (hash) document.getElementById(hash)?.scrollIntoView();
    return () => {
      window.removeEventListener('pageshow', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);
  function toggle(key: string) {
    const updated = done.includes(key) ? done.filter(id => id !== key) : [...done, key];
    saveStored(progressKey, updated);
    setDone(updated);
  }
  const next = chapters[index + 1];
  const finished = done.includes(path);
  const outline = <Outline index={index} done={done} />;
  return <main className="course">
    <a className="course-skip" href="#lesson">Skip to lesson</a>
    <header className="course-top">
      <a className="identity" href="/" aria-label="Dryrun home"><img src="/dryrun.svg" alt="" width="31" height="31" /><span className="brand-name">dryrun<span>.</span></span></a>
      <a className="course-home" href={roadmap}>Python DSA roadmap</a>
      <a className="course-compiler" aria-label="Python compiler" href={compiler}><Terminal size={17}/> <span>Python compiler</span></a>
      <ThemeButton theme={theme} onChange={value => {
        changeTheme(value); applyTheme(value); saveStored(preferencesKey, { ...loadPreferences(), theme: value });
      }}/>
    </header>
    <div className="course-layout">
      <aside>{outline}</aside>
      <details className="mobile-outline"><summary><BookOpen size={17}/> Course outline <ChevronDown size={15}/></summary>{outline}</details>
      <article id="lesson">
        {index ? <PatternLesson pattern={patterns[index-1]} number={index} done={done} toggle={toggle}/> : <Foundations/>}
        <footer>
          <button type="button" aria-pressed={finished} onClick={() => toggle(path)}>
            {finished ? <><CheckCircle2 size={17}/> Completed</> : <><Check size={17}/> Mark complete</>}</button>
          {index > 0 && <a href={chapters[index-1].path}><ArrowLeft size={15}/>Previous</a>}
          <a className="button primary" href={next?.path ?? interview}>{next?.heading ?? 'Top Interview 150'} <ArrowRight size={16}/></a>
        </footer>
        <small>Checkmarks are saved in this browser.</small>
      </article>
    </div>
  </main>;
}
