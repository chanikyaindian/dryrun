import { interviewCatalog } from '../js/interview-catalog.js';
import { interviewLessons } from '../js/interview-lessons.js';
import { interviewNotes } from './interviewNotes.ts';
import { interview, problemPath } from './pages.ts';

// Loaded with the interview collection, never with the standalone compiler.
export const problems = interviewCatalog.map(([number, name, key, level, group]) => {
  const title = String(name), slug = String(key), topic = String(group);
  const { code, output } = interviewLessons[slug as keyof typeof interviewLessons];
  const note = interviewNotes[slug];
  const page = {
    path: problemPath(slug),
    title: title + ' | Python Solution · Dryrun',
    heading: title + ' in Python',
    description: note.goal + ' Trace the Python solution to LeetCode ' + number + ' step by step.',
  };
  return { id: Number(number), title, slug, difficulty: String(level), topic, code, output, ...note, page };
});
export const problemByPath = new Map(problems.map(problem => [problem.page.path, problem]));

export function InterviewStudy({ problem }: { problem: typeof problems[number] }) {
  const { id, topic, difficulty, title, slug, approach, time, space, code, output, page } = problem;
  const peers = problems.filter(item => item.topic === topic);
  const index = peers.indexOf(problem);
  const related = [...peers.slice(index + 1), ...peers.slice(0, index)].slice(0, 2);
  const checkpoints = code.split('\n').flatMap((line, i) => {
    const match = line.match(/# Step: (.+?) \| (.+)/);
    return match ? [<li key={i}><strong>Line {i + 1} · {match[1]}</strong>{match[2]}</li>] : [];
  });
  return <article className="study-note problem-note">
    <div className="problem-topic">{topic} · {difficulty}</div>
    <h2>{title}</h2>
    <p>{problem.goal}</p>
    <h3>Approach</h3>
    <p>{approach}</p>
    <dl aria-label="Time and space complexity">
      <div><dt>Time complexity</dt><dd>{time}</dd></div>
      <div><dt>Auxiliary space</dt><dd>{space}</dd></div>
    </dl>
    <p className="cost-note">Costs exclude the example setup and returned result unless specified.</p>
    <div className="study-links">
      <a href={page.path + '#inspect'}>Step through the code</a>
      <a href={page.path + '#watch'}>Watch replay</a>
    </div>
    <details>
      <summary>What to watch for</summary>
      <ul>{checkpoints}</ul>
    </details>
    <details>
      <summary>Expected output</summary>
      <pre>{output}</pre>
    </details>
    <div className="study-links">
      <a href={interview}>All interview problems</a>
      <a href={'https://leetcode.com/problems/' + slug + '/'} target="_blank" rel="noreferrer">LeetCode #{id} ↗</a>
    </div>
    {!!related.length && <nav aria-label="Related problems">
      <h3>More in {topic}</h3>
      {related.map(item => <a key={item.slug} href={item.page.path}>{item.title}</a>)}
    </nav>}
  </article>;
}
