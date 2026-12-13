// Hand-authored snapshots keep the lessons independent of the Python runtime.
export type Frame = {
  active: number[];
  state: string;
  note: string;
  values?: string[];
  markers?: Record<string, number>;
  visited?: number[];
  band?: [number, number];
  // Original input indices, in stack or heap order.
  stored?: number[];
};

function step(active: number[], state: string, note: string, extra: Partial<Frame> = {}): Frame {
  return { active, state, note, ...extra };
}

export const walkthroughs: Record<string, Frame[]> = {
  hashing: [
    step([0], 's × 1', 'Read the first s. Start its count at one.'),
    step([1], 's × 1   w × 1', 'The next letter gets a separate entry.'),
    step([2], 's × 1   w × 1   i × 1', 'All three letters have appeared once so far.'),
    step([3], 's × 2   w × 1   i × 1', 'Update the existing entry for s.'),
    step([4], 's × 3   w × 1   i × 1', 'The last s brings its count to three.'),
    step([0], 's × 3', 'Scan from the start again. Skip s because it repeats.'),
    step([1], 'w × 1   →   w', 'Both w and i are unique. The first one in the word is w.'),
  ],
  'two-pointers': [
    step([0,4], '1 + 10 = 11', 'For a target of 11 the outer pair works immediately.', { markers: { left: 0, right: 4 } }),
    step([0,4], '11 > 10', 'Try the same array with target 10. The sum is too high, so move right inward.', { markers: { left: 0, right: 4 } }),
    step([0,3], '1 + 7 = 8', 'Now the sum is too low. Move left toward a larger number.', { markers: { left: 0, right: 3 } }),
    step([1,3], '3 + 7 = 10   →   [1, 3]', 'The sum matches. Return the two indices.', { markers: { left: 1, right: 3 } }),
  ],
  'sliding-window': [
    step([0,1,2], '2 + 1 + 5 = 8    best 8', 'Add the first three values to set the initial best.', { band: [0,2] }),
    step([1,2,3], '8 − 2 + 1 = 7    best 8', 'Drop the 2 and bring in a 1. The total falls by one.', { band: [1,3] }),
    step([2,3,4], '7 − 1 + 3 = 9    best 9', 'Keep 5 and 1 in place. The incoming 3 makes this the best window.', { band: [2,4] }),
    step([3,4,5], '9 − 5 + 2 = 6    best 9', 'The final window sums to 6. Return the earlier best of 9.', { band: [3,5] }),
  ],
  'prefix-sum': [
    step([0], 'prefix[0] = 0', 'The empty prefix comes before the first input value.', { values: ['0'] }),
    step([1], '0 + 3 = 3', 'Add the first number to the empty prefix.', { values: ['0','3'] }),
    step([2], '3 + 1 = 4', 'The second prefix covers 3 and 1.', { values: ['0','3','4'] }),
    step([3], '4 + 4 = 8', 'Append the running total through the third number.', { values: ['0','3','4','8'] }),
    step([4], '8 + 2 = 10', 'The fourth prefix now covers the entire input.'),
    step([1,4], 'prefix[4] − prefix[1] = 7', 'For indices 1 through 3, subtract the first 3 from 10. That leaves 1 + 4 + 2.', { markers: { '−': 1, '+': 4 } }),
  ],
  kadane: [
    step([0], 'ending 3    best 3', 'Begin with the first number as a one-element subarray.', { band: [0,0] }),
    step([1], 'ending −2    best 3', 'Extending gives −2, which beats starting over at −5.', { band: [0,1] }),
    step([2], 'ending 4    best 4', 'Drop the negative total. Starting at 4 beats carrying −2 forward.', { band: [2,2] }),
    step([3], 'ending 6    best 6', 'Extend the new subarray by 2 to reach 6.', { band: [2,3] }),
    step([4], 'ending 5    best 6', 'The last value lowers the running sum. The best is still 4 + 2.', { band: [2,4] }),
  ],
  'binary-search': [
    step([2], 'lo 0    mid 2    hi 5', 'The middle value meets the target. Save index 2 as a possible answer and search earlier positions.', { markers: { mid: 2 }, band: [0,4] }),
    step([1], 'lo 0    mid 1    hi 2', 'The new middle value is 3. All values to its left are also too small.', { markers: { mid: 1 }, band: [0,1] }),
    step([2], 'lo = hi = 2', 'The search range is empty. The first 4 sits at index 2.', { markers: { first: 2 } }),
  ],
  'sorting-intervals': [
    step([], '[7,9]   [1,4]   [3,5]', 'The input ranges arrive out of order.'),
    step([0], '[1,4]   [3,5]   [7,9]', 'Sort by start time and keep the first interval.'),
    step([0,1], '3 ≤ 4', 'The next interval begins before the first one ends.'),
    step([0], 'max(4, 5) = 5', 'Extend the end to 5. The two overlapping intervals become one.'),
    step([0,2], '[1,5]   [7,9]', 'The last interval starts after 5. Keep it separate.'),
  ],
  'fast-slow-pointers': [
    step([0], 'slow A    fast A', 'Both pointers start at the head. Wait until they move to compare them.', { markers: { slow: 0, fast: 0 } }),
    step([1,2], 'slow B    fast C', 'Slow follows one link. Fast passes B and lands on C.', { markers: { slow: 1, fast: 2 } }),
    step([2,1], 'slow C    fast B', 'Fast follows C to D and takes the return link to B.', { markers: { slow: 2, fast: 1 } }),
    step([3], 'slow D    fast D    →    True', 'Fast goes through C to D. Slow arrives at D too, proving a cycle.', { markers: { slow: 3, fast: 3 } }),
  ],
  'monotonic-stack': [
    step([0], 'stack [0]', 'Push index 0. Its value 2 needs a greater neighbor.', { stored: [0] }),
    step([1], 'stack [0, 1]', 'The 1 resolves nothing. Push its index too.', { stored: [0, 1] }),
    step([1,2], 'stack [0]    answer[1] = 4', 'The 4 beats 1. Pop index 1 and record its answer.', { stored: [0] }),
    step([0,2], 'stack []    answer[0] = 4', 'Compare again. The 4 also beats 2, so pop index 0.', { stored: [] }),
    step([2], 'stack [2]', 'Push the index of 4 onto the empty stack.', { stored: [2] }),
    step([3], 'stack [2, 3]', 'Push index 3. Neither remaining index has a greater neighbor ahead.', { stored: [2, 3] }),
    step([0,1], 'answer [4, 4, −1, −1]', 'The first two values found 4. The last two keep the default −1.', { stored: [2, 3] }),
  ],
  'heap-top-k': [
    step([0], 'heap [5]', 'Put the first candidate into the min-heap.', { stored: [0] }),
    step([1], 'heap [1, 5]', 'Fill the second slot. The smaller value sits at the root.', { stored: [1, 0], visited: [0] }),
    step([2], 'heap [5, 8]', 'Adding 8 overfills the heap. Pop the smallest value, 1.', { stored: [0, 2], visited: [0] }),
    step([3], 'heap [5, 8]', 'The 3 is smaller than both survivors, so it leaves immediately.', { stored: [0, 2], visited: [0,2] }),
    step([4], 'heap [7, 8]    root 7', 'The 7 replaces 5. The smaller of the top two is the second largest.', { stored: [4, 2], visited: [2] }),
  ],
  dfs: [
    step([0], 'visit A', 'Mark A as seen. Take the first unvisited edge.'),
    step([1], 'A → B', 'Visit B. Its neighbor A has already been seen.', { visited: [0] }),
    step([3], 'A → B → D', 'Visit D. Its only neighbor is B, so this branch is finished.', { visited: [0,1] }),
    step([1], 'return to B', 'Resume the call at B. There are no more neighbors to try.', { visited: [0,1,3] }),
    step([0], 'return to A', 'Resume the call at A. The C branch is still unexplored.', { visited: [0,1,3] }),
    step([2], 'order A, B, D, C', 'Visit C last. Returning through a node does not add it to the order again.', { visited: [0,1,3] }),
  ],
  bfs: [
    step([0], 'queue [A]', 'Start at A with distance zero.'),
    step([0], 'queue [B, C]', 'Remove A. Discover B and C at distance one and enqueue both.', { visited: [1,2] }),
    step([1], 'queue [C, D]', 'Remove B. Discover D at distance two and place it behind C.', { visited: [0,2,3] }),
    step([2], 'queue [D]', 'Remove C. Its only neighbor A is already known.', { visited: [0,1,3] }),
    step([3], 'queue []    dist[D] = 2', 'Remove D. The shortest path from A goes through B in two edges.', { visited: [0,1,2] }),
  ],
  backtracking: [
    step([0], 'path []', 'Each left branch skips a letter. Each right branch takes it.'),
    step([1], 'skip a', 'Keep the path empty and decide about b.'),
    step([3], 'save []', 'Skip b as well. Save a copy of the empty path.'),
    step([1], 'path []', 'Return to the decision about b.', { visited: [3] }),
    step([4], 'save [b]', 'Take b and save the second subset.', { visited: [3] }),
    step([0], 'pop b    →    []', 'Undo b and return to the first choice.', { visited: [3,4] }),
    step([2], 'take a', 'Start a new branch with a in the path.', { visited: [3,4] }),
    step([5], 'save [a]', 'Skip b. The third subset has only a.', { visited: [3,4] }),
    step([2], 'path [a]', 'Return with a still in the path.', { visited: [3,4,5] }),
    step([6], 'save [a, b]', 'Take b too. Save a copy before undoing the choices.', { visited: [3,4,5] }),
    step([0], '[]   [b]   [a]   [a, b]', 'Pop b and then a. All four saved copies survive.', { visited: [3,4,5,6] }),
  ],
  greedy: [
    step([], 'finish times 3, 4, 5, 6', 'Consider meetings in order of their finish times.'),
    step([0], 'end = 3', 'Take the meeting that finishes earliest.'),
    step([0,2], 'end = 4', 'The meeting from 3 to 4 starts exactly when the first one ends.'),
    step([0,2], '2 < 4    skip', 'The meeting from 2 to 5 starts too early. Leave the end time unchanged.'),
    step([0,2,3], 'end = 6    total 3', 'The last meeting starts at 4. All three chosen meetings fit.'),
  ],
  'dynamic-programming': [
    step([0,1], 'dp[0] = dp[1] = 1', 'One way to stay at the start and one way to climb a single stair.', { values: ['1','1'] }),
    step([2], '1 + 1 = 2', 'Stair 2 can follow stair 0 or stair 1. Add their counts.', { values: ['1','1','2'], visited: [0,1] }),
    step([3], '1 + 2 = 3', 'To reach stair 3, take two steps from 1 or one step from 2.', { values: ['1','1','2','3'], visited: [1,2] }),
    step([4], '2 + 3 = 5', 'Reuse the counts at stairs 2 and 3. No earlier count needs recalculating.', { values: ['1','1','2','3','5'], visited: [2,3] }),
    step([5], '3 + 5 = 8', 'The two possible last moves give eight ways to climb five stairs.', { visited: [3,4] }),
  ],
};

// Each column keeps its identity while the example changes its value.
function sequence(labels: string[], rows: [string[], number[], string, string][]) {
  return { labels, frames: rows.map(([values, active, state, note]) => step(active, state, note, { values })) };
}

export const basics: Record<string, ReturnType<typeof sequence>> = {
  values: sequence(['score','bonus','goal?'], [
    [['3'], [0], 'score = 3', 'Start the game with three points.'],
    [['3','2'], [1], 'bonus = 2', 'Store the bonus separately. The score is still 3.'],
    [['5','2'], [0], 'score = 3 + 2', 'Add the old score and bonus, then replace the score with 5.'],
    [['5','2','True'], [2], '5 ≥ 5', 'The comparison includes equality. You reached the goal.'],
  ]),
  types: sequence(['items','groups','left'], [
    [['17'], [0], 'int("17") → 17', 'Convert the text to a number before doing arithmetic.'],
    [['17','3'], [1], '17 // 5 = 3', 'Three full groups of five use fifteen items.'],
    [['17','3','2'], [2], '17 % 5 = 2', 'The remainder tells you how many items are left.'],
  ]),
  conditions: sequence(['score','valid?','result'], [
    [['78'], [0], 'score = 78', 'Start with the score to check.'],
    [['78','yes'], [1], '0 ≤ 78 ≤ 100', 'The score is in range. Skip the invalid branch.'],
    [['78','yes','Pass'], [2], '78 ≥ 60', 'Take the first matching branch and skip the rest.'],
  ]),
  strings: sequence(['word 1','word 2'], [
    [['Red','Blue'], [0,1], 'strip()', 'Trim spaces at the ends of the text.'],
    [['red','blue'], [0,1], 'lower().split()', 'Convert to lowercase and split the text into two words.'],
    [['red','blue'], [0,1], 'red-blue', 'Join the words with a hyphen between them.'],
  ]),
  lists: sequence(['0','1','2','3'], [
    [['8','3','6'], [0,1,2], 'copy = [8, 3, 6]', 'The boxes show a. Its alias points to the same list. The copy is separate.'],
    [['8','4','6'], [1], 'alias[1] = 4', 'Changing the alias changes a. The copy still contains 3.'],
    [['8','4','6','9'], [3], 'a.append(9)', 'Append a new last element.'],
    [['8','4','6'], [3], 'a.pop() → 9', 'Remove and return the last item. The copy still holds [8, 3, 6].'],
  ]),
  loops: sequence(['0','1','2','3','4'], [
    [['3','−1','5','0','9'], [0], 'total = 3', 'Add 3 to the starting total of zero.'],
    [['3','−1','5','0','9'], [1], 'continue', 'Skip the negative score. The total stays at 3.'],
    [['3','−1','5','0','9'], [2], 'total = 8', 'Add the next positive score.'],
    [['3','−1','5','0','9'], [3], 'break', 'Stop at zero. The loop never reaches 9.'],
  ]),
  functions: sequence(['0','1','2'], [
    [['2','8','9'], [0], '2 < 5', 'Use the default target of 5. The first item is too small.'],
    [['2','8','9'], [1], 'return 1', 'The 8 qualifies. Return its position immediately.'],
    [[], [], 'return −1', 'Try an empty list. The loop never starts, so the function reaches its last return.'],
  ]),
  tuples: sequence(['point','row','col'], [
    [['(2,5)'], [0], 'point = (2, 5)', 'A tuple keeps both coordinates together.'],
    [['(2,5)','2','5'], [1,2], 'row, col = point', 'Unpack the coordinates in order.'],
    [['(2,5)','5','2'], [1,2], 'row, col = col, row', 'Read both old values before assigning either name. The tuple stays the same.'],
  ]),
  maps: sequence(['0','1','2'], [
    [['Bo','Ali','Bo'], [0], 'first["Bo"] = 0', 'Remember Bo and save the first position.'],
    [['Bo','Ali','Bo'], [1], 'first["Ali"] = 1', 'Ali is new. Add a second entry.'],
    [['Bo','Ali','Bo'], [2], 'first["Bo"] → 0', 'Bo is already in the set. Preserve the original index.'],
  ]),
  matrices: sequence(['col 0','col 1','col 2'], [
    [['0','0','0'], [0,1,2], 'grid[0]', 'Build the first row with three zeros.'],
    [['0','7','0'], [1], 'grid[0][1] = 7', 'Change the middle cell of the first row.'],
    [['0','0','0'], [0,1,2], 'grid[1]', 'Inspect the second row. It is a separate list, so all three cells stay zero.'],
  ]),
  'sorting-basics': sequence(['first','second','third'], [
    [['A 3','B 7','C 3'], [1], 'key = score', 'Compare the score in each pair. B has the highest score.'],
    [['B 7','A 3','C 3'], [0], 'reverse = True', 'Put the largest score first.'],
    [['B 7','A 3','C 3'], [1,2], '3 = 3', 'The tied players keep their original order. A stays before C.'],
  ]),
  collections: sequence(['front','back'], [
    [['A','B'], [0,1], 'stack and queue', 'Both containers start with A followed by B.'],
    [['A','B'], [1], 'stack.pop() → B', 'The stack removes the most recent addition.'],
    [['A','B'], [0], 'queue.popleft() → A', 'The separate queue removes the oldest addition.'],
  ]),
  nodes: sequence(['head','next','end'], [
    [['3','8','None'], [0], 'cur = head', 'Start at the first node and print 3.'],
    [['3','8','None'], [1], 'cur = cur.next', 'Follow the link to the next node and print 8.'],
    [['3','8','None'], [2], 'cur is None', 'The second node has no successor. Stop before reading another value.'],
  ]),
  'call-stack': sequence(['n=3','n=2','n=1','n=0'], [
    [['3+?'], [0], 'total(3)', 'The first call waits for total(2).'],
    [['3+?','2+?'], [1], 'total(2)', 'The second call waits for total(1).'],
    [['3+?','2+?','1+?'], [2], 'total(1)', 'One more call reaches the base case.'],
    [['3+?','2+?','1+?','0'], [3], 'return 0', 'At zero the recursion stops. Return the first known value.'],
    [['3+?','2+?','1','0'], [2], '1 + 0 = 1', 'Resume the waiting call for 1.'],
    [['3+?','3','1','0'], [1], '2 + 1 = 3', 'Pass its answer back to the call for 2.'],
    [['6','3','1','0'], [0], '3 + 3 = 6', 'The original call can now return 6.'],
  ]),
  complexity: sequence(['0','1','2'], [
    [['−8','−3','−3'], [0], 'best = −8', 'Start with an actual value from the list.'],
    [['−8','−3','−3'], [1], 'best = −3', 'One comparison finds a larger value.'],
    [['−8','−3','−3'], [2], '3 visits    best = −3', 'A tie leaves the answer unchanged. Doubling the list length doubles the visits.'],
  ]),
};
