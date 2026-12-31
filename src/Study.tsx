import { useState } from 'react';
import { applyTheme, ThemeButton } from './ThemeButton';
import { loadPreferences, preferencesKey, saveStored } from './workspace';
import { compiler, examplePath, interview, roadmap, visualizer, type ExampleName } from './pages.ts';
import { lessons } from './lessons.ts';

export function StudyLinks() {
  return <nav className="study-links" aria-label="Learning guides">
    <a href="/">DSA visualizer</a>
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
      <p>Write or paste Python code in the editor. Choose <strong>Run code</strong> for console output or <strong>Visualize</strong> to follow changes line by line.</p>
      <details><summary>How do I enter input?</summary>
        <p>Paste this example into the editor, choose Run code, type your name in the console and press Enter. Python reads the value as text.</p>
        <pre><code>{'name = input("Name? ")\nprint("Hello", name)'}</code></pre>
        <p>Enter <code>Ada</code> and the program prints <code>Hello Ada</code>.</p>
      </details>
      <details><summary>How do I trace a loop or a function?</summary>
        <p>Choose Visualize, then Next step. Open Variables to inspect the current values. For recursion, switch to Call tree to follow nested calls and their returns.</p>
      </details>
      <details><summary>Do I need to install Python?</summary>
        <p>No. Dryrun’s free online compiler downloads Python into your browser on the first run. You can start without an account. Keep programs short for replay because long traces have execution limits.</p>
      </details>
    </>}
    {lesson && <StudyLinks />}
  </section>;
}

export function HomeStudy() {
  return <section className="study-home">
    <h2>How do I start learning DSA in Python?</h2>
    <p>Start with a list you can trace by hand. Predict the first swap in <a href={examplePath('Bubble sort')}>bubble sort</a>, then choose Watch to check your prediction. Try a different list or write your own version in the <a href={compiler}>online Python compiler</a>.</p>
    <StudyLinks />
  </section>;
}

function TraceGuide() {
  return <>
    <p>In a dry run, you follow a program line by line and track how its variables change. Dryrun’s Python code visualizer lets you step forward or backward and check your predictions against the actual values.</p>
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

export function StudyPage() {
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
      <h1>Python code visualizer</h1>
      <TraceGuide />
    </article>
    <nav aria-label="Continue learning"><a href="/">DSA visualizer</a>
      <a href={roadmap}>Python DSA roadmap</a>
      <a href={interview}>Interview practice</a></nav>
  </main>;
}
