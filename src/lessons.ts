import type { ExampleName } from './pages.ts';

type Lesson = {
  question: string;
  answer: string;
  trace: string;
  cost: string;
  challenge: string;
  next: ExampleName;
};

// Each walkthrough follows the unedited program in js/samples.js.
export const lessons: Record<ExampleName, Lesson> = {
  'Bubble sort': {
    question: 'Why does the largest value move to the end?',
    answer: 'Bubble sort swaps adjacent values when the left one is larger. After each pass, the largest remaining value is in its final position.',
    trace: 'Swap 5 and 2. Then 9 passes 1 and 6, leaving [2, 5, 1, 6, 9]. The next pass can ignore 9.',
    cost: 'O(n²) time and O(1) extra space. This version completes every pass even on sorted input.',
    challenge: 'Start with a sorted list. How many swaps occur? Can you stop after a pass with no swaps?',
    next: 'Insertion sort',
  },
  'Binary search': {
    question: 'How does binary search find 23 in two checks?',
    answer: 'Binary search halves a sorted range after each unsuccessful comparison. The order tells you which half cannot contain the target.',
    trace: 'Index 3 holds 12. Since 12 is smaller than 23, move lo to 4 and keep hi at 7. The new midpoint is index 5, which holds 23.',
    cost: 'O(log n) time and O(1) extra space for this iterative search.',
    challenge: 'Change target to 17. Watch lo cross hi. Why does the loop end without printing anything?',
    next: 'Two Sum (dict)',
  },
  'Insertion sort': {
    question: 'What stays sorted after each insertion?',
    answer: 'Insertion sort keeps a sorted prefix. It saves the next key, shifts larger values one place right and puts the key into the gap.',
    trace: 'Insert 3 before 7. When the key is 5, only 7 moves. The first three values are now [3, 5, 7].',
    cost: 'O(n²) worst case, O(n) for sorted input and O(1) extra space.',
    challenge: 'Try two equal keys. Why does using > instead of >= keep their original order?',
    next: 'Binary search',
  },
  'Recursion (Fibonacci)': {
    question: 'Why does fib(4) make nine calls?',
    answer: 'Each Fibonacci call above 1 creates two smaller calls. Only fib(0) and fib(1) return immediately. Counting the initial call gives nine calls in total.',
    trace: 'Open Call tree. The left branch returns fib(3) = 2 and the right returns fib(2) = 1. The root adds them to get 3. Notice that fib(2) runs twice.',
    cost: 'Exponential time, bounded by O(2ⁿ), and O(n) stack space without caching.',
    challenge: 'Predict how many calls fib(5) makes, then check the tree. Which results could you cache?',
    next: 'Grid DP',
  },
  'Linked list reverse': {
    question: 'Why save the next node before reversing a link?',
    answer: 'Saving nxt preserves access to the rest of the list when cur.next is redirected toward the previous node.',
    trace: 'Node 1 first points to None. Node 2 then points to 1. After the last iteration, prev becomes the new head of 3 → 2 → 1.',
    cost: 'O(n) time and O(1) extra space. The nodes are reused.',
    challenge: 'Inspect head after the loop. Add print(head.next.val) to check the middle node.',
    next: 'Binary search tree',
  },
  'Binary search tree': {
    question: 'Where does 4 go in this search tree?',
    answer: 'Insert smaller keys on the left and larger keys on the right until an empty child is reached. This implementation sends equal keys right.',
    trace: 'The root is 5. Follow its left link to 3, then its right link to place 4. The sibling of 4 is 1.',
    cost: 'One insertion takes O(h) time and stack space for height h. Sorted insertions can make h grow to n.',
    challenge: 'Insert [1, 3, 4, 5, 8] instead. How many branches do you follow to reach 8?',
    next: 'BFS with queue',
  },
  'BFS with queue': {
    question: 'How does breadth-first search visit each node once?',
    answer: 'BFS processes a first-in, first-out queue. Marking a neighbor as seen when it enters the queue prevents duplicate visits.',
    trace: 'Visit 1 and queue 2 and 3. Node 2 adds 4 behind 3. When 3 also leads to 4, the seen set blocks a second copy. The order is [1, 2, 3, 4].',
    cost: 'O(V + E) time and O(V) extra space for V reachable vertices and E edges in their adjacency lists.',
    challenge: 'Reverse the neighbors of 1. Which two nodes trade places in the output?',
    next: 'Binary search tree',
  },
  'Sliding window': {
    question: 'How can you reuse the sum of a moving window?',
    answer: 'Add the incoming value and subtract the value that just left. A fixed-size sliding window avoids summing the same elements again.',
    trace: 'The first three values sum to 8. Add 1 and remove 2 to get 7. The next two sums are 9 and 6, so the best is 9.',
    cost: 'O(n) time and O(1) extra space for a running sum.',
    challenge: 'Try all negative numbers. Initializing best to 0 assumes a nonnegative maximum. What would a safer initial value be?',
    next: 'Kadane',
  },
  'Monotonic stack': {
    question: 'Why store indices instead of temperatures?',
    answer: 'Each index represents a day still waiting for a warmer day. The distance between two indices gives the wait directly.',
    trace: 'At 72, pop 69 and 71. Their waits are one and two days respectively. The earlier 75 stays on the stack until 76 arrives.',
    cost: 'O(n) time because each index enters and leaves the stack at most once. The stack uses O(n) space.',
    challenge: 'Add another 76. Does an equal temperature count as a warmer day?',
    next: 'Sliding window',
  },
  Kadane: {
    question: 'When should a maximum subarray start over?',
    answer: 'Kadane’s algorithm starts over when extending the previous sum would be worse than taking the current value alone.',
    trace: 'After −3 the running sum is −2. Restart at 4, keep −1, then add 2 and 1. The best contiguous sum is 6.',
    cost: 'O(n) time and O(1) extra space for a nonempty input.',
    challenge: 'Try [-5, -2, -8]. Why does starting with a[0] allow the answer to be negative?',
    next: 'Sliding window',
  },
  Heap: {
    question: 'Why does heappop return the smallest item?',
    answer: 'A Python min-heap keeps each parent no larger than its children. The minimum is at the root even when the rest of the list looks unsorted.',
    trace: 'Pushing 1 moves it above 3. After all six pushes, repeated removals yield [1, 2, 3, 5, 8, 9].',
    cost: 'Each push or pop takes O(log n) time at worst. This full run takes O(n log n) time and O(n) space.',
    challenge: 'Stop after the second pop. Can you predict the new root without sorting the heap?',
    next: 'Binary search tree',
  },
  'Grid DP': {
    question: 'How many paths cross a 4 × 4 grid?',
    answer: 'There are 20 paths from the top left to the bottom right when each move goes right or down. Every interior cell adds the counts from above and left.',
    trace: 'The first row and column each have one way in. The next row becomes [1, 2, 3, 4]. The final cell receives 10 paths from each direction.',
    cost: 'O(n × m) time and space for n rows and m columns.',
    challenge: 'Try a 1 × 4 grid. Which loops still execute?',
    next: 'Knapsack',
  },
  Knapsack: {
    question: 'Why does 0/1 knapsack scan capacity backwards?',
    answer: 'Scanning backwards reads the previous item’s results before overwriting them. That prevents the current item from being chosen more than once.',
    trace: 'At capacity 4, weights 1 and 3 give 15 + 20 = 35. The single item of weight 4 gives only 30, so the best value stays 35.',
    cost: 'O(n × cap) time and O(cap) extra space for n items and integer capacity cap.',
    challenge: 'Change the capacity to 3. Which items still fit together?',
    next: 'Grid DP',
  },
  Intervals: {
    question: 'How do you know when two intervals overlap?',
    answer: 'Sort by start point. If the next start is at or before the last merged end, extend that end to the larger endpoint.',
    trace: 'After sorting, [1, 3] meets [2, 6]. The merged list becomes [[1, 6], [8, 10], [15, 18]]. Inspect merged to see the result.',
    cost: 'O(n log n) time including sorting and O(n) space for the result and sort workspace.',
    challenge: 'Change [8, 10] to [6, 10]. Should intervals that touch at one endpoint merge?',
    next: 'Insertion sort',
  },
  Trie: {
    question: 'How do words share a prefix in a trie?',
    answer: 'A trie stores one character per edge. Words with the same prefix follow the same nodes until their next characters differ.',
    trace: 'cat creates c → a → t. Inserting car reuses c and a, adding only r. The word do creates a separate branch from the root.',
    cost: 'Expected O(L) time per insertion for L characters with dictionary lookups. New nodes need at most O(L) extra space.',
    challenge: 'Add ca after car. Watch the end flag change without creating a new branch.',
    next: 'Binary search tree',
  },
  'Subsets (backtracking)': {
    question: 'Why are there eight subsets of three values?',
    answer: 'Each distinct value can be included or skipped. Three independent decisions give 2³ = 8 paths, including the empty subset.',
    trace: 'The first path includes [1, 2, 3]. Undo the last choice to save [1, 2]. Copying the path preserves both results as the search continues.',
    cost: 'O(n × 2ⁿ) time and output space to copy all subsets, with O(n) working space.',
    challenge: 'Replace path[:] with path. What happens when all saved entries refer to the same list?',
    next: 'Permutations',
  },
  Permutations: {
    question: 'How does backtracking generate every ordering?',
    answer: 'Choose one unused index, explore the remaining choices, then undo the choice. Three distinct values give 3 × 2 × 1 = 6 orderings.',
    trace: 'After saving [1, 2, 3], the search removes 3 and then 2. It can now choose 3 before 2 to form [1, 3, 2].',
    cost: 'O(n × n!) time and output space to store all orderings, plus O(n) working space.',
    challenge: 'Try two identical values. Why can different index choices produce the same ordering?',
    next: 'Subsets (backtracking)',
  },
  'Two Sum (dict)': {
    question: 'How does a dictionary solve Two Sum in one pass?',
    answer: 'Store the index of each value after looking up its complement. Looking first ensures that the current index cannot pair with itself.',
    trace: 'For 2 the missing value is 7, so store 2 at index 0. At 7, the lookup finds 2. The program prints the indices [0, 1].',
    cost: 'O(n) expected time with dictionary lookups and O(n) extra space.',
    challenge: 'Try [3, 3] with target 6. Which occurrence is already in the dictionary?',
    next: 'Binary search',
  },
};
