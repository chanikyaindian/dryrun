import { SAMPLES } from '../js/samples.js';

export type ExampleName = keyof typeof SAMPLES;
type Group = 'Arrays' | 'Search' | 'Graphs and trees' | 'Recursion' | 'Backtracking' | 'Dynamic programming' | 'Collections';
export const topics: [ExampleName, Group, string][] = [
  ['Bubble sort', 'Arrays', 'Compare neighbors and swap them when they’re out of order.'],
  ['Binary search', 'Search', 'Halve the search range until you find the target.'],
  ['Insertion sort', 'Arrays', 'Move each value into place in the sorted part of the array.'],
  ['Recursion (Fibonacci)', 'Recursion', 'Follow calls down to their base cases, then combine the returns.'],
  ['Linked list reverse', 'Graphs and trees', 'Reverse a list by rewiring one next pointer at a time.'],
  ['Binary search tree', 'Graphs and trees', 'Insert keys by comparing them with the nodes along a branch.'],
  ['BFS with queue', 'Graphs and trees', 'Explore outward from a starting node using a queue.'],
  ['Sliding window', 'Arrays', 'Carry a running sum as a fixed-size window moves.'],
  ['Monotonic stack', 'Collections', 'Keep candidates in order and remove them as they’re resolved.'],
  ['Kadane', 'Dynamic programming', 'Track the best subarray ending at the current index.'],
  ['Heap', 'Collections', 'Insert values and remove them in priority order.'],
  ['Grid DP', 'Dynamic programming', 'Build each cell from the paths counted above and to its left.'],
  ['Knapsack', 'Dynamic programming', 'Update the best value possible for each capacity.'],
  ['Intervals', 'Arrays', 'Sort ranges and combine overlapping neighbors.'],
  ['Trie', 'Graphs and trees', 'Share common prefixes as strings are added to a tree.'],
  ['Subsets (backtracking)', 'Backtracking', 'Make an include-or-skip decision for each element.'],
  ['Permutations', 'Backtracking', 'Choose an unused value, save a complete path, and undo the choice.'],
  ['Two Sum (dict)', 'Search', 'Look up the complement of each number in a dictionary.'],
];

export type Mode = 'library' | 'interview' | 'write' | 'watch' | 'inspect';
export const origin = 'https://dryrun.maaya.tech';
export const compiler = '/python-compiler/';
export const library = '/examples/';
export const roadmap = '/python-dsa/';
export const visualizer = '/python-visualizer/';
export const interview = '/top-interview-150/';
export const problemPath = (slug: string) => '/problems/' + slug + '/';
export const examplePath = (key: string) => '/examples/' + key.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '') + '/';
export const examples = new Map(topics.map(([key]) => [examplePath(key), key]));
const subject: Partial<Record<ExampleName, string>> = {
  'Recursion (Fibonacci)': 'Recursion Visualizer in Python | Fibonacci Call Tree',
  'BFS with queue': 'BFS Visualizer in Python | Graph Traversal with a Queue',
  'Two Sum (dict)': 'Two Sum in Python | Visualize the Dictionary Approach',
  'Subsets (backtracking)': 'Python Backtracking Visualizer | Generate Subsets',
  'Binary search': 'Binary Search Visualizer in Python | Step-by-Step Trace',
  'Linked list reverse': 'Reverse a Linked List in Python | Pointer Visualization',
  Kadane: 'Kadane’s Algorithm in Python | Maximum Subarray Visualizer',
  'Grid DP': 'Grid Paths in Python | Dynamic Programming Visualizer',
  Knapsack: '0/1 Knapsack Visualizer | Python Dynamic Programming',
  Intervals: 'Merge Intervals in Python | Step-by-Step Visualization',
  Heap: 'Python Min-Heap Visualizer | Push and Pop with heapq',
};
export const pages = [
  { path: '/', title: 'Online Python Compiler & DSA Visualizer · Dryrun', heading: 'See Python in motion.',
    description: 'Write and run Python online, visualize algorithms line by line and explore data structures. Learn DSA with 18 editable examples and 150 interview walkthroughs.' },
  { path: library, title: '18 Interactive Python Algorithm Examples · Dryrun', heading: 'Learn DSA with Python.',
    description: 'Explore 18 Python examples by topic. Edit the code and replay sorting, graph traversal, recursion, backtracking and dynamic programming step by step.' },
  { path: roadmap, title: 'Python DSA Roadmap with 18 Practice Examples · Dryrun', heading: 'Python DSA roadmap',
    description: 'Learn DSA in Python in seven stages, from sorting lists to graph traversal and dynamic programming. Practice with editable code and visual walkthroughs.' },
  { path: visualizer, title: 'Python Code Visualizer | Step-by-Step Execution · Dryrun', heading: 'Python code visualizer',
    description: 'See how a Python visualizer works with a two-step binary search trace. Inspect variables, follow recursive calls and run your own code in the browser.' },
  { path: compiler, title: 'Online Python Compiler with Code Visualizer · Dryrun', heading: 'Online Python compiler',
    description: 'Write and run Python in your browser. Enter input, inspect output, follow variables and replay each line with the interactive Python visualizer.' },
  { path: interview, title: 'Top Interview 150 · Python Solutions & Visualizations | Dryrun', heading: 'Top Interview 150',
    description: 'Practice 150 interview problems with editable Python solutions. Filter by topic and difficulty, save problems and replay each algorithm step by step.' },
  ...topics.map(([name, , summary]) => ({
    path: examplePath(name),
    title: (subject[name] ?? name.replace(/\b[a-z]/g, letter => letter.toUpperCase()) + ' Visualizer in Python') + ' · Dryrun',
    heading: name + ' in Python', description: summary + ' Edit the Python example and visualize ' + name + ' step by step in Dryrun.',
  })),
];

// Only published examples belong in metadata. Never serialize a local draft.
export function pageSchema({ path, title, description }: typeof pages[number], lessonCode?: string) {
  const sample = examples.get(path);
  const code = sample ? SAMPLES[sample] : lessonCode;
  return {
    '@context': 'https://schema.org', url: origin + path, name: title, description, inLanguage: 'en',
    isPartOf: { '@type': 'WebSite', name: 'Dryrun', url: origin + '/' },
    ...(code ? { '@type': 'SoftwareSourceCode', programmingLanguage: 'Python', codeSampleType: 'full', text: code }
      : path === roadmap || path === visualizer ? { '@type': 'LearningResource', isAccessibleForFree: true,
          ...(path === roadmap ? {
            learningResourceType: 'Study guide', educationalLevel: 'Beginner to intermediate',
            teaches: ['Python data structures', 'Sorting and searching', 'Recursion', 'Graph traversal', 'Dynamic programming'],
            hasPart: topics.map(([name]) => ({ '@type': 'LearningResource', name, url: origin + examplePath(name) })),
          } : { learningResourceType: 'Worked example' }) }
      : path === interview || path === library ? { '@type': 'CollectionPage' }
      : { '@type': 'WebApplication', applicationCategory: 'EducationalApplication', operatingSystem: 'Any', isAccessibleForFree: true }),
  };
}

export function follow(action: () => void) {
  return (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (event.button || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    action();
  };
}

export function pagePath(key?: string) {
  if (key?.startsWith('interview:')) return problemPath(key.slice('interview:'.length));
  if (key === 'bubble-demo') return examplePath('Bubble sort');
  return key && Object.hasOwn(SAMPLES, key) ? examplePath(key) : compiler;
}

export function routeFor(mode: Mode, key?: string) {
  if (mode === 'library') return library;
  if (mode === 'interview') return interview;
  const state = key === 'bubble-demo' ? '?demo=bubble' : '';
  return pagePath(key) + (mode === 'write' && !state ? '' : '#' + mode + state);
}

export function parseRoute({ pathname, hash }: Pick<Location, 'pathname' | 'hash'>) {
  const path = pathname.replace(/\/index\.html$/, '/').replace(/\/?$/, '/');
  const [view, search] = hash.slice(1).split('?');
  const params = new URLSearchParams(search);
  const problem = /^\/problems\/([a-z0-9-]+)\/$/.exec(path)?.[1];
  const lesson = problem ?? params.get('lesson');
  const example = lesson ? null : params.get('example');
  const mode: Mode = view === 'watch' || view === 'inspect' || view === 'write' || view === 'interview' || view === 'library'
    ? view : path === interview ? 'interview' : problem || path === compiler || examples.has(path) ? 'write' : 'library';
  const key = lesson ? 'interview:' + lesson : params.get('demo') === 'bubble' ? 'bubble-demo' :
    example && Object.hasOwn(SAMPLES, example) ? example : examples.get(path);
  return { mode, key, invalid: Boolean(example && !Object.hasOwn(SAMPLES, example)) };
}
