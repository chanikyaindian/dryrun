import { useEffect, useState } from 'react';
import { applyTheme, ThemeButton } from './ThemeButton';
import { loadPreferences, preferencesKey, readStored, saveStored } from './workspace';
import { compiler, examplePath, interview, problemPath, roadmap, visualizer, type ExampleName } from './pages.ts';
import { lessons } from './lessons.ts';

export function StudyLinks() {
  return <nav className="study-links" aria-label="Learning guides">
    <a href={roadmap}>Python DSA roadmap</a>
    <a href={visualizer}>Python code visualizer</a>
  </nav>;
}

export function StudyNote({ sample }: { sample?: ExampleName }) {
  const lesson = sample && lessons[sample];
  return <section className="study-note">
    {lesson ? <>
      <h2>{lesson.question}</h2>
      <p>{lesson.answer}</p>
      <details><summary>Walk through the example</summary><p>{lesson.trace}</p></details>
      <details><summary>Time and space complexity</summary><p>{lesson.cost}</p></details>
      <details><summary>Try a variation</summary><p>{lesson.challenge}</p></details>
      <p>Next up · <a href={examplePath(lesson.next)}>{lesson.next}</a></p>
    </> : <>
      <h2>Run Python and see each step</h2>
      <p>Write or paste Python code in the online compiler. Choose <strong>Run code</strong> for console output or <strong>Visualize</strong> to follow changes line by line.</p>
      <details><summary>How do I enter input?</summary>
        <p>Paste this example into the editor, choose Run code, type your name in the console and press Enter. Python reads the value as text.</p>
        <pre><code>{'name = input("Name? ")\nprint("Hello", name)'}</code></pre>
      </details>
      <details><summary>How do I trace a loop or a function?</summary>
        <p>Choose Visualize, then Next step. Open Variables to inspect the current values. For recursion, switch to Call tree to follow nested calls and their returns.</p>
      </details>
      <details><summary>Do I need to install Python?</summary>
        <p>No. Dryrun loads Python in your browser on the first run. Use small examples for replay because long traces have execution limits.</p>
      </details>
    </>}
    {lesson && <StudyLinks />}
  </section>;
}

export function HomeStudy() {
  return <section className="study-home">
    <h2>How do I start learning DSA in Python?</h2>
    <p>Start with a list you can trace by hand. Predict the first swap in bubble sort, then choose Watch to check your prediction. When you can explain the swap, change the list and try again.</p>
    <StudyLinks />
  </section>;
}

const stages: [string, string, ExampleName[]][] = [
  ['Lists and sorting', 'Keep track of the sorted part of a list. Count the shifts and swaps on nearly sorted input.', ['Bubble sort', 'Insertion sort', 'Intervals']],
  ['Search and hashing', 'Compare halving a sorted range with looking up a missing value in a dictionary. Which approach works without sorting?', ['Binary search', 'Two Sum (dict)']],
  ['Windows and stacks', 'Look for work you can reuse. Keep a running sum for a fixed window or save unresolved indices on a stack.', ['Sliding window', 'Monotonic stack']],
  ['Recursion and backtracking', 'Draw the calls for a small input. Pause when a call returns and identify the choice that gets undone.', ['Recursion (Fibonacci)', 'Subsets (backtracking)', 'Permutations']],
  ['Links, trees and priority queues', 'Follow a reference as it changes. Compare a tree ordered by key with a heap ordered by priority.', ['Linked list reverse', 'Binary search tree', 'Trie', 'Heap']],
  ['Graph traversal', 'Write the queue after each visit. Check why two paths to the same vertex still produce just one visit.', ['BFS with queue']],
  ['Dynamic programming', 'Define what a single cell means before filling a table. Then see when a single running value is enough.', ['Grid DP', 'Knapsack', 'Kadane']],
];

function TraceGuide() {
  return <>
    <p>A Python code visualizer shows the line that ran and the values it changed. In Dryrun, you can step backwards, inspect variables and follow recursive calls in a call tree.</p>
    <div className="study-actions"><a className="button primary" href={compiler}>Visualize my Python</a>
      <a className="button neutral" href={examplePath('Binary search') + '#inspect'}>Open a live trace</a></div>
    <h2>How does binary search find 23?</h2>
    <p>The list is sorted. Compare the target with the middle value, then keep only the side that can still contain it.</p>
    <figure className="study-figure">
      {[3, 5].map((mid, i) => <div key={mid}>
        <strong>{i ? '2. Search indices 4 through 7' : '1. Search indices 0 through 7'}</strong>
        <div className="study-array">{[2,5,8,12,16,23,38,56].map((n,j) =>
          <span key={n} data-current={mid === j} data-out={i === 1 && j < 4}>{n}</span>)}</div>
        <p>{i ? 'Index 5 holds 23. The console prints “found at 5”.' : 'Index 3 holds 12. Set lo to 4 because 12 is smaller than 23.'}</p>
      </div>)}
      <figcaption>Indices start at zero. The purple cell marks the midpoint of each search.</figcaption>
    </figure>
    <h2>What should I watch while the code runs?</h2>
    <p>Choose Visualize to step through individual lines. Use Variables to compare lo, hi and mid. Choose Watch for a shorter replay of the main decisions.</p>
    <p>Try changing the target to 2. Predict the next midpoint after 12, then <a href={examplePath('Binary search')}>edit the example</a> and check.</p>
    <h2>How can I visualize recursion?</h2>
    <p>Open <a href={examplePath('Recursion (Fibonacci)') + '#watch'}>Fibonacci</a>, choose Call tree and step through fib(4). The two branches return 2 and 1, so the root returns 3. Look for the two calls to fib(2) that repeat the same work.</p>
  </>;
}

const checkpoints = [
  ['Can you merge two overlapping ranges after sorting by start time?', 'Merge Intervals', 'merge-intervals'],
  ['Why should you check for the complement before storing the current index?', 'Two Sum', 'two-sum'],
  ['What must be at the top of the stack when you read a closing bracket?', 'Valid Parentheses', 'valid-parentheses'],
  ['Which choice do you undo before exploring the next branch?', 'Permutations', 'permutations'],
  ['How does the height of a node depend on its two children?', 'Maximum Depth of Binary Tree', 'maximum-depth-of-binary-tree'],
  ['When should you mark a cell visited to avoid adding it to the queue twice?', 'Number of Islands', 'number-of-islands'],
  ['Which two neighbors can contribute to the cheapest path to a cell?', 'Minimum Path Sum', 'minimum-path-sum'],
];
const progressKey = 'dryrun.roadmap.completed';

function Roadmap() {
  const [completed, setCompleted] = useState<string[]>([]);
  useEffect(() => {
    const stored = readStored<string[]>(progressKey, []);
    if (Array.isArray(stored)) setCompleted(stages.map(([title]) => title).filter(title => stored.includes(title)));
  }, []);
  const next = stages.findIndex(([title]) => !completed.includes(title));
  return <>
    <p>Learn data structures and algorithms in Python in seven stages. Start with loops, conditions and functions, then trace 18 editable examples from sorting to dynamic programming.</p>
    <div className="study-actions">
      <a className="button primary" href={next < 0 ? interview : completed.length ? '#stage-' + (next + 1) : examplePath('Bubble sort') + '#watch'}>
        {next < 0 ? 'Practice interview problems' : completed.length ? 'Continue with ' + stages[next][0].toLowerCase() : 'Watch the first example'}</a>
      <a className="button neutral" href={visualizer}>How to trace code</a>
    </div>
    <div className="road-progress">
      <strong aria-live="polite">{completed.length} of {stages.length} stages complete</strong>
      <progress aria-label="Roadmap progress" max={stages.length} value={completed.length} />
      <small>Saved in this browser</small>
    </div>
    <h2>What order should I learn DSA in?</h2>
    <p>Pick a stage, predict the next step in an example, then run it. Use the checkpoint to explain your reasoning before trying the interview problem.</p>
    <ol className="study-path">{stages.map(([title, hint, items], i) => {
      const [question, problem, slug] = checkpoints[i];
      const done = completed.includes(title);
      return <li key={title} id={'stage-' + (i + 1)} data-done={done}>
        <h3>{title}</h3><p>{hint}</p>
        <div>{items.map(name => <a key={name} href={examplePath(name)}>{name}</a>)}</div>
        <p className="checkpoint"><strong>Checkpoint</strong> {question}</p>
        <div className="practice-row"><a href={problemPath(slug)}>Practice {problem} →</a>
          <label><input type="checkbox" checked={done} aria-label={'Complete ' + title} onChange={() => {
            const updated = done ? completed.filter(t => t !== title) : [...completed, title];
            setCompleted(updated);
            saveStored(progressKey, updated);
          }} />{done ? 'Completed' : 'Mark complete'}</label>
        </div>
      </li>;
    })}</ol>
    <h2>Which Python data structure should I use?</h2>
    <table className="road-cost"><thead><tr><th>Task</th><th>Python operation</th><th>Time</th></tr></thead>
      <tbody>
        <tr><td>Read by index</td><td><code>items[i]</code> on a list</td><td>O(1)</td></tr>
        <tr><td>Push onto a stack</td><td><code>list.append(x)</code></td><td>O(1) amortized</td></tr>
        <tr><td>Remove the oldest item</td><td><code>deque.popleft()</code></td><td>O(1)</td></tr>
        <tr><td>Check membership</td><td><code>x in seen</code> for a set</td><td>O(1) average</td></tr>
        <tr><td>Remove the minimum</td><td><code>heapq.heappop(h)</code></td><td>O(log n)</td></tr>
      </tbody>
    </table>
    <p>For example, removing the first item of a Python list shifts the remaining items and costs O(n). A deque avoids those shifts. Compare the queue at each step in <a href={examplePath('BFS with queue')}>breadth-first search</a>.</p>
    <h2>When am I ready for interview problems?</h2>
    <p>Write a solution in the <a href={compiler}>Python compiler</a> from memory. Predict the output, describe the time and space cost and test one edge case. Then choose a related problem from <a href={interview}>Top Interview 150</a> and compare your approach with its Python solution.</p>
  </>;
}

export function StudyPage({ path }: { path: string }) {
  const [theme, setTheme] = useState(() => loadPreferences().theme);
  return <main className="study-page">
    <nav aria-label="Study navigation"><a className="identity" href="/"><img src="/dryrun.svg" alt="" width="32" height="32" /><span className="brand-name">dryrun<span>.</span></span></a>
      <a href={compiler}>Python compiler</a><a href="/examples/">Examples</a>
      <ThemeButton theme={theme} onChange={value => {
        setTheme(value);
        applyTheme(value);
        saveStored(preferencesKey, { ...loadPreferences(), theme: value });
      }} /></nav>
    <article>
      <h1>{path === roadmap ? 'Python DSA roadmap' : 'Python code visualizer'}</h1>
      {path === visualizer ? <TraceGuide /> : <Roadmap />}
    </article>
    <nav aria-label="Continue learning"><a href="/">DSA visualizer</a>
      {path === roadmap ? <a href={visualizer}>Python visualizer</a> : <a href={roadmap}>Python DSA roadmap</a>}
      <a href={interview}>Interview practice</a></nav>
  </main>;
}
