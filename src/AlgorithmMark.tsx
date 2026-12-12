import type { ExampleName } from './Library';

function drawing(name: ExampleName) {
  const box = (x: number, y: number, w: number, h: number, active = false) =>
    <rect key={x + '-' + y} x={x} y={y} width={w} height={h} rx="3" fill={active ? 'var(--solid)' : 'var(--light)'} />;
  const dot = (x: number, y: number, active = false) =>
    <circle key={x + '-' + y} cx={x} cy={y} r="8" fill={active ? 'var(--solid)' : 'var(--light)'} />;
  switch (name) {
    case 'Bubble sort':
    case 'Insertion sort':
      return <>{(name === 'Bubble sort' ? [22, 44, 30, 54, 14] : [14, 25, 36, 48, 21]).map((h, i) =>
        box(8 + i * 18, 68 - h, 12, h, name === 'Bubble sort' ? i === 1 || i === 2 : i === 4))}
        {name === 'Insertion sort' && <path d="M86 38Q83-1 36 25m1-9-1 9 9 1" />}</>;
    case 'Binary search':
    case 'Sliding window':
    case 'Kadane':
    case 'Two Sum (dict)':
      return <>{[0, 1, 2, 3, 4].map(i => box(3 + i * 19, 32, 16, 21, name === 'Binary search' ? i === 2 : name === 'Two Sum (dict)' ? i === 0 || i === 4 : i > 0 && i < 4))}
        {name === 'Binary search' ? <path d="M49 10v15m-6-6 6 6 6-6M11 60v7h76v-7" /> :
          name === 'Two Sum (dict)' ? <path d="M10 25C13 4 84 4 87 25M45 14h8m-4-4v8" /> :
            <path d="M19 24v-5h59v5M19 61v5h59v-5" />}</>;
    case 'Linked list reverse':
      return <><path d="M11 53 49 28l38 25M24 36l-7 13 14 1m32-3-9-15 16 1" />
        {dot(11, 53)}{dot(49, 28, true)}{dot(87, 53)}</>;
    case 'Grid DP':
    case 'Knapsack':
      return <>{Array.from({ length: 12 }, (_, i) => box(10 + (i % 4) * 20, 12 + Math.floor(i / 4) * 20, 16, 16, [0, 4, 5, 6, 10, 11].includes(i)))}</>;
    case 'Monotonic stack':
      return <>{[0, 1, 2].map(i => box(18, 56 - i * 17, 43, 12, i === 2))}<path d="M77 62V17m-7 7 7-7 7 7" /></>;
    case 'Intervals':
      return <>{box(5, 18, 47, 11)}{box(36, 36, 56, 11, true)}{box(16, 54, 51, 11)}</>;
    case 'BFS with queue':
      return <><path d="M16 40 48 13l35 26-29 26-38-25 67-1" />{dot(16, 40, true)}{dot(48, 13)}{dot(83, 39, true)}{dot(54, 65)}</>;
    default: {
      const full = name === 'Binary search tree' || name === 'Heap' || name === 'Permutations';
      return <><path d="M10 68 27 40l22-27 22 27M27 40l17 28" />
        {full && <><path d="M56 68 71 40l17 28" />{dot(56, 68)}{dot(88, 68)}</>}
        {dot(49, 13, true)}{dot(27, 40, !full)}{dot(71, 40)}{dot(10, 68)}{dot(44, 68)}</>;
    }
  }
}

export function AlgorithmMark({ name }: { name: ExampleName }) {
  return <svg className="algorithm-mark" viewBox="0 0 98 80" fill="none" stroke="currentColor"
    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{drawing(name)}</svg>;
}
