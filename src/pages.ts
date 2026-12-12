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
export const interview = '/top-interview-150/';
export const examplePath = (key: string) => '/examples/' + key.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '') + '/';
export const examples = new Map(topics.map(([key]) => [examplePath(key), key]));
export const pages = [
  { path: '/', title: 'Dryrun · Online Python Compiler & DSA Visualizer', heading: 'Learn DSA with Python.',
    description: 'Run Python online and visualize algorithms line by line. Explore sorting, trees and dynamic programming, or step through your own Python code in Dryrun.' },
  { path: compiler, title: 'Online Python Compiler with Code Visualizer · Dryrun', heading: 'Online Python compiler',
    description: 'Write and run Python 3.13 in your browser. Enter input, inspect output, follow variables and replay each line with the interactive Python visualizer.' },
  { path: interview, title: 'Top Interview 150 · Python Solutions & Visualizations | Dryrun', heading: 'Top Interview 150',
    description: 'Practice 150 interview problems with editable Python solutions. Filter by topic and difficulty, save problems and replay each algorithm step by step.' },
  ...topics.map(([name, , summary]) => ({
    path: examplePath(name), title: name + ' in Python · Code & Visualization | Dryrun',
    heading: name + ' in Python', description: summary + ' Edit the Python example and visualize ' + name + ' step by step in Dryrun.',
  })),
];

// Only published examples belong in metadata. Never serialize a local draft.
export function pageSchema({ path, title, description }: typeof pages[number]) {
  const sample = examples.get(path);
  return {
    '@context': 'https://schema.org', url: origin + path, name: title, description, inLanguage: 'en',
    ...(sample ? { '@type': 'SoftwareSourceCode', programmingLanguage: 'Python', codeSampleType: 'full', text: SAMPLES[sample] }
      : path === interview ? { '@type': 'CollectionPage' }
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
  if (key?.startsWith('interview:')) return interview;
  if (key === 'bubble-demo') return examplePath('Bubble sort');
  return key && Object.hasOwn(SAMPLES, key) ? examplePath(key) : compiler;
}

export function routeFor(mode: Mode, key?: string) {
  if (mode === 'library') return '/';
  if (mode === 'interview') return interview;
  const state = key?.startsWith('interview:') ? '?lesson=' + encodeURIComponent(key.slice('interview:'.length))
    : key === 'bubble-demo' ? '?demo=bubble' : '';
  return pagePath(key) + (mode === 'write' && !state ? '' : '#' + mode + state);
}

export function parseRoute({ pathname, hash }: Pick<Location, 'pathname' | 'hash'>) {
  const path = pathname.replace(/\/index\.html$/, '/').replace(/\/?$/, '/');
  const [view, search] = hash.slice(1).split('?');
  const params = new URLSearchParams(search);
  const lesson = params.get('lesson');
  const example = params.get('example');
  const mode: Mode = view === 'watch' || view === 'inspect' || view === 'write' || view === 'interview' || view === 'library'
    ? view : path === interview ? 'interview' : path === compiler || examples.has(path) ? 'write' : 'library';
  const key = params.get('demo') === 'bubble' ? 'bubble-demo' : lesson ? 'interview:' + lesson :
    example && Object.hasOwn(SAMPLES, example) ? example : examples.get(path);
  return { mode, key, invalid: Boolean(example && !Object.hasOwn(SAMPLES, example)) };
}
