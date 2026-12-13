// Costs describe the core solution, excluding the example harness and returned output unless noted.
type Note = { goal: string; approach: string; time: string; space: string };
export const interviewNotes: Record<string, Note> = {
  'merge-sorted-array': {
    goal: "Merge two sorted arrays into the spare capacity at the end of the first array.",
    approach: "Merge the two sorted ranges from the back. Writing the largest remaining value first keeps every unread value in the first array safe. Here 8 fills the last slot before 7 moves.",
    time: 'O(m+n)', space: 'O(1)',
  },
  'remove-element': {
    goal: "Remove every occurrence of a chosen value in place and return the length of the retained prefix.",
    approach: "Keep a write index for the next retained value. Skipping each 3 lets 1 and 2 move left. Only the prefix ending just before the write index matters.",
    time: 'O(n)', space: 'O(1)',
  },
  'remove-duplicates-from-sorted-array': {
    goal: "Keep one copy of each value in a sorted array and return its new length.",
    approach: "Sorted input places duplicates together. Compare each number with the last one written so the three copies of 2 occupy a single slot.",
    time: 'O(n)', space: 'O(1)',
  },
  'remove-duplicates-from-sorted-array-ii': {
    goal: "Allow up to two copies of each value in a sorted array while preserving order.",
    approach: "Allow the first two values through. After that, a match two written positions back means another copy would be the third in a sorted run.",
    time: 'O(n)', space: 'O(1)',
  },
  'majority-element': {
    goal: "Find the value that occupies more than half the array.",
    approach: "Boyer–Moore voting cancels unlike pairs. Pick a new candidate whenever the balance reaches zero. A guaranteed majority survives cancellation. Without that guarantee, count the candidate again.",
    time: 'O(n)', space: 'O(1)',
  },
  'rotate-array': {
    goal: "Shift an array right by k positions, wrapping the displaced values around to the front.",
    approach: "Reduce the shift modulo the array length. Reverse everything to move the last two values to the front, then reverse each section to restore its internal order.",
    time: 'O(n)', space: 'O(1)',
  },
  'best-time-to-buy-and-sell-stock': {
    goal: "Find the best profit from buying once and selling on a later day, or return zero if prices only fall.",
    approach: "Track the cheapest purchase seen so far and test each price as a sale. Buying at 2 and selling at 8 beats the earlier rise from 3 to 6.",
    time: 'O(n)', space: 'O(1)',
  },
  'best-time-to-buy-and-sell-stock-ii': {
    goal: "Maximize profit across any number of trades while holding at most one share.",
    approach: "With repeated trades allowed, collect every positive daily difference. Consecutive gains add up to the same profit as holding through a rising stretch.",
    time: 'O(n)', space: 'O(1)',
  },
  'jump-game': {
    goal: "Decide whether the last index is reachable when each number sets the maximum jump from that position.",
    approach: "Keep the farthest reachable index. An index beyond it cannot help extend the range. In the sample, the jump of 3 at index 2 reaches the last cell.",
    time: 'O(n)', space: 'O(1)',
  },
  'jump-game-ii': {
    goal: "Find the fewest jumps needed to reach the last index of a reachable array.",
    approach: "Treat all positions reachable in the same number of jumps as one layer. At its boundary, commit one jump to the farthest position seen. This version assumes the end is reachable.",
    time: 'O(n)', space: 'O(1)',
  },
  'h-index': {
    goal: "Find the largest h such that at least h papers each have h or more citations.",
    approach: "Count papers in citation buckets capped at the number of papers. Scan downwards until at least h papers have h or more citations. Larger citation counts cannot raise the limit above n.",
    time: 'O(n)', space: 'O(n)',
  },
  'insert-delete-getrandom-o1': {
    goal: "Build a set that supports insertion, removal and uniform random selection in average constant time.",
    approach: "Store values densely and map each value to its index. Removing 4 moves the last value, 8, into its slot. Update that index before popping so every remaining value is equally likely to be sampled.",
    time: 'O(1) expected per operation', space: 'O(n)',
  },
  'product-of-array-except-self': {
    goal: "For each index, compute the product of every other number without using division.",
    approach: "Write the product strictly to the left of each index, then multiply by the product strictly to its right. With one zero, only the zero’s own position gets a nonzero result.",
    time: 'O(n)', space: 'O(1) beyond the result',
  },
  'gas-station': {
    goal: "Find a starting station that lets an empty tank complete a circular route, or report that no start works.",
    approach: "When the tank goes negative, every start since the last reset also fails at that station. Try the following station and use the total fuel balance to decide whether any circuit works.",
    time: 'O(n)', space: 'O(1)',
  },
  'candy': {
    goal: "Give each child at least one candy and more than any lower-rated neighbor, using as few candies as possible.",
    approach: "Sweep right to satisfy each higher rating relative to its left neighbor. Sweep back using the larger of the existing count and the right neighbor’s requirement. Equal ratings impose no extra candy.",
    time: 'O(n)', space: 'O(n)',
  },
  'trapping-rain-water': {
    goal: "Calculate how much water collects between bars of different heights after rain.",
    approach: "Move inward from the shorter boundary. Its running maximum determines the water above that bar. Between walls 3 and 4 the interior bars hold 3, 2 and 3 units.",
    time: 'O(n)', space: 'O(1)',
  },
  'roman-to-integer': {
    goal: "Convert a Roman numeral into its integer value, including subtractive pairs such as IV.",
    approach: "Read the numeral backwards. Subtract a symbol when it precedes a larger one and add it otherwise. In IV the V contributes 5 before I takes 1 away.",
    time: 'O(n)', space: 'O(1)',
  },
  'integer-to-roman': {
    goal: "Write a positive integer in standard Roman numerals.",
    approach: "Consume the largest Roman unit that fits, including subtractive pairs. The number 1944 breaks into 1000, 900, 40 and 4, giving M, CM, XL and IV.",
    time: 'O(1) for 1–3999', space: 'O(1) for this range',
  },
  'length-of-last-word': {
    goal: "Count the characters in the final word, ignoring trailing spaces.",
    approach: "Skip spaces at the end and count backwards to the next space. Only the letters of today contribute, regardless of how many spaces follow.",
    time: 'O(n)', space: 'O(1)',
  },
  'longest-common-prefix': {
    goal: "Find the longest starting sequence of characters shared by all input strings.",
    approach: "Begin with the first word and trim its prefix until every new word starts with it. Flight and flip share three letters, but flow leaves two. For n words, repeated slicing of a prefix of length L can cost quadratic time.",
    time: 'O(nL + L²)', space: 'O(n + L)',
  },
  'reverse-words-in-a-string': {
    goal: "Reverse the order of words and separate them with single spaces.",
    approach: "Split on whitespace to discard empty fields. Visit words from right to left, adding one separating space. Repeated string concatenation can copy the growing result.",
    time: 'O(n²) worst case with string copying', space: 'O(n)',
  },
  'zigzag-conversion': {
    goal: "Read a string by rows after writing it down and diagonally up across a fixed number of rows.",
    approach: "Walk through r rows, reversing direction at the top and bottom. With three rows, A, E and I land together. Repeatedly extending immutable row strings can copy earlier characters.",
    time: 'O(n² + r) worst case', space: 'O(n + r)',
  },
  'find-the-index-of-the-first-occurrence-in-a-string': {
    goal: "Find the first starting index of a pattern in a string, or return −1 when it is absent.",
    approach: "Slide a slice of pattern length m across n characters. The first equality gives the earliest start. In cababc the slice bab begins at index 2.",
    time: 'O(nm) worst case', space: 'O(m)',
  },
  'text-justification': {
    goal: "Arrange words into lines of a fixed width and distribute spaces to align both margins where possible.",
    approach: "Pack as many of the n words as fit a line of width W. Divide spare spaces across gaps and assign remainders from the left. The last line is left aligned. Repeated concatenations can copy a line per word.",
    time: 'O(nW) worst case', space: 'O(W) beyond output',
  },
  'valid-palindrome': {
    goal: "Check whether a string reads the same in both directions after ignoring case and non-alphanumeric characters.",
    approach: "Skip punctuation from both ends and compare the next letters without case. A single mismatch rules out a palindrome. The spaces and comma in the example never need to be copied.",
    time: 'O(n)', space: 'O(1)',
  },
  'is-subsequence': {
    goal: "Decide whether deleting zero or more characters from the text can produce a given string without reordering.",
    approach: "Advance the pattern index only when the next required letter appears. Taking the earliest available match leaves the most room to find the rest of ace.",
    time: 'O(n) for text length n', space: 'O(1)',
  },
  'two-sum-ii-input-array-is-sorted': {
    goal: "Find two distinct positions in a sorted array whose values add to the target, using one-based indexing.",
    approach: "On sorted input, move the left end inward if the sum is too small and the right end if it is too large. Return one-based positions for 3 and 6.",
    time: 'O(n)', space: 'O(1)',
  },
  'container-with-most-water': {
    goal: "Choose two vertical lines that can hold the most water between them.",
    approach: "The shorter line limits the water level. Moving only the taller line would reduce width without improving that limit. Record the current area before discarding the shorter side.",
    time: 'O(n)', space: 'O(1)',
  },
  '3sum': {
    goal: "Find all unique triples of values from distinct indices that sum to zero.",
    approach: "Sort a copy, fix one value and search inward for a pair that cancels it. Skip repeated anchors and equal pair values after a hit to emit each triple once.",
    time: 'O(n²)', space: 'O(n) beyond output',
  },
  'minimum-size-subarray-sum': {
    goal: "Find the shortest contiguous block of positive numbers whose sum reaches the target.",
    approach: "Positive values let you shrink a qualifying window until the sum drops below the target. Each end moves only forward. The final pair of fours reaches 8 in two positions.",
    time: 'O(n)', space: 'O(1)',
  },
  'longest-substring-without-repeating-characters': {
    goal: "Find the length of the longest substring in which no character occurs twice.",
    approach: "Remember each character’s latest index. On a repeat inside the window, jump past the previous occurrence. Ignore older repeats so the left edge never moves backwards.",
    time: 'O(n) expected', space: 'O(u) for u distinct characters',
  },
  'substring-with-concatenation-of-all-words': {
    goal: "Find every start position where all the given equal-length words occur back to back in any order, including repeats.",
    approach: "For m words of equal width w, scan the n characters one alignment at a time. Drop leading words when a count exceeds its quota. Slicing costs w per chunk and the k matching starts are sorted at the end.",
    time: 'O((n + m)w + k log k)', space: 'O(mw + k)',
  },
  'minimum-window-substring': {
    goal: "Find the shortest substring that covers every required character with its full multiplicity.",
    approach: "Count the missing characters of a target of length m. Expand until all are present, then trim the left edge. The scan is linear, but copying every improved substring of the n-character text can be quadratic.",
    time: 'O(n² + m) worst case', space: 'O(n + m)',
  },
  'valid-sudoku': {
    goal: "Check that the filled cells of a Sudoku board contain no repeated digits in any row, column or box.",
    approach: "Track digits by row, column and 3 × 3 box. Skip empty cells. The two fives in this board conflict in the same box even though they occupy different rows and columns.",
    time: 'O(1) for a 9 × 9 board', space: 'O(1) for a 9 × 9 board',
  },
  'spiral-matrix': {
    goal: "Visit every cell of a matrix in clockwise spiral order, starting at the top left.",
    approach: "Walk the four outer edges clockwise, moving each boundary inward after visiting it. Recheck the boundaries before turning back so a lone center cell appears once.",
    time: 'O(rows × columns)', space: 'O(1) beyond output',
  },
  'rotate-image': {
    goal: "Rotate a square image 90 degrees clockwise in place.",
    approach: "Transpose the square by swapping across the main diagonal, then reverse each row. The original first column becomes the top row in reverse order.",
    time: 'O(n²) for side n', space: 'O(1)',
  },
  'set-matrix-zeroes': {
    goal: "Clear each row and column that contained a zero in the original matrix.",
    approach: "Record whether the first row and column originally contain zeroes. Use their remaining cells as flags, clear the interior, and only then clear the flagged borders.",
    time: 'O(rows × columns)', space: 'O(1)',
  },
  'game-of-life': {
    goal: "Compute the next generation of a cell grid using the eight neighbors of each cell.",
    approach: "Read the old state from the lowest bit and write the next state into the second bit. A final shift updates all cells together, so the vertical line becomes horizontal.",
    time: 'O(rows × columns)', space: 'O(1)',
  },
  'ransom-note': {
    goal: "Decide whether the available letters can spell a message when each letter can be used only once.",
    approach: "Count letters in the magazine and spend one occurrence per requested letter. The second a in aba fails because the magazine has only one.",
    time: 'O(n + m) expected', space: 'O(u) for u distinct letters',
  },
  'isomorphic-strings': {
    goal: "Check whether a consistent one-to-one substitution turns one string into the other.",
    approach: "Check mappings in both directions. Repeated g can map to repeated d, but assigning both a and b to a single target letter breaks the reverse mapping.",
    time: 'O(n) expected', space: 'O(u) for u distinct symbols',
  },
  'word-pattern': {
    goal: "Check whether pattern symbols and words in a sentence have a one-to-one correspondence.",
    approach: "Split n characters into words and match them to m pattern symbols. Two maps enforce a one-to-one pairing, so the two middle b symbols must both mean pine.",
    time: 'O(n + m) expected', space: 'O(n + m)',
  },
  'valid-anagram': {
    goal: "Determine whether rearranging the letters of one string can produce the other.",
    approach: "Count letters in the first string and subtract each letter of the second. Equal lengths plus no exhausted count guarantee that every occurrence is matched.",
    time: 'O(n) expected', space: 'O(u) for u distinct letters',
  },
  'group-anagrams': {
    goal: "Group words that contain exactly the same letters with the same frequencies.",
    approach: "Use each word’s sorted letters as its dictionary key. Tea and eat share aet, while tan and ant share ant. Store the original words in each bucket.",
    time: 'O(nk log(k+1)) for n words of length at most k', space: 'O(nk + n)',
  },
  'two-sum': {
    goal: "Find two distinct indices whose values add up to a target in an unsorted array.",
    approach: "Look up the missing partner before storing the current index. When 3 arrives, its complement 8 is already at index 1. Looking first prevents a number from pairing with itself.",
    time: 'O(n) expected', space: 'O(n)',
  },
  'happy-number': {
    goal: "Decide whether repeatedly summing the squares of a number’s digits eventually reaches one.",
    approach: "Replace a number by the sum of its squared digits. Reaching 1 succeeds, while a repeated state proves a cycle. Here d bounds digits per number and s counts distinct states.",
    time: 'O(d × s) upper bound', space: 'O(s)',
  },
  'contains-duplicate-ii': {
    goal: "Check whether two equal values appear at distinct indices no more than k positions apart.",
    approach: "Keep only the latest index of each value because it gives the shortest possible gap. The first two fours are too far apart, but the final pair is adjacent.",
    time: 'O(n) expected', space: 'O(u) for u distinct values',
  },
  'longest-consecutive-sequence': {
    goal: "Find the length of the longest run of consecutive integer values in an unsorted array.",
    approach: "Start counting only at numbers without a predecessor in the set. The run from 1 through 4 is explored once even though those values arrive out of order.",
    time: 'O(n) expected', space: 'O(n)',
  },
  'summary-ranges': {
    goal: "Compress sorted distinct integers into the smallest set of consecutive ranges.",
    approach: "Extend a range while the next sorted number differs by one. Emit both endpoints for a run and only the number for a singleton such as 7.",
    time: 'O(n) for fixed-width numbers', space: 'O(1) beyond output',
  },
  'merge-intervals': {
    goal: "Combine overlapping intervals into disjoint ranges that cover the same points.",
    approach: "Sort by start time. Each interval either extends the last merged end or starts a new range. Touching endpoints count as overlap, so the ranges meeting at 10 join.",
    time: 'O(n log n)', space: 'O(n)',
  },
  'insert-interval': {
    goal: "Add an interval to a sorted list of disjoint intervals and merge any overlaps.",
    approach: "Copy ranges ending before the new interval. Grow its endpoints across every overlap, then append the untouched suffix. Inserting [3, 6] bridges two previously separate ranges.",
    time: 'O(n)', space: 'O(n) including slices',
  },
  'minimum-number-of-arrows-to-burst-balloons': {
    goal: "Find the fewest vertical lines that together intersect every balloon’s horizontal span.",
    approach: "Shoot at the earliest ending balloon’s right edge. This point also hits every remaining interval starting at or before it. In the example one shot at 3 bursts three balloons.",
    time: 'O(n log n)', space: 'O(n) for sorting',
  },
  'valid-parentheses': {
    goal: "Decide whether each opening bracket has a matching closing bracket in the correct nesting order.",
    approach: "Push opening brackets. Each closing bracket must match the most recent unclosed one. The crossed pair fails even though both types occur equally often.",
    time: 'O(n)', space: 'O(n)',
  },
  'simplify-path': {
    goal: "Reduce an absolute Unix path to its canonical form by resolving dots, parent directories and repeated slashes.",
    approach: "Split the absolute path on slashes. Ignore empty parts and single dots, pop a directory for a double dot when possible, then join the remaining names under the root.",
    time: 'O(n) for n characters', space: 'O(n)',
  },
  'min-stack': {
    goal: "Design a stack that can report its smallest value in constant time alongside normal stack operations.",
    approach: "Store a running minimum at every stack depth. Popping removes a value and its matching minimum together. Two copies of 1 demonstrate why a single minimum variable is insufficient.",
    time: 'O(1) amortized per operation', space: 'O(n)',
  },
  'evaluate-reverse-polish-notation': {
    goal: "Evaluate a postfix expression in which each operator follows its two operands.",
    approach: "Push operands until an operator arrives. Pop the right operand first to preserve subtraction and division order. Dividing magnitudes and restoring the sign truncates −7 / 3 toward zero.",
    time: 'O(n) for n fixed-width tokens', space: 'O(n)',
  },
  'basic-calculator': {
    goal: "Evaluate sums and differences with nested parentheses and unary minus.",
    approach: "Build multi-digit numbers as you scan. At an opening parenthesis save the outer total and sign. Restore both at the closing parenthesis to apply the nested result once.",
    time: 'O(n) for bounded arithmetic', space: 'O(d) for nesting depth d',
  },
  'linked-list-cycle': {
    goal: "Determine whether following next pointers will eventually revisit a node.",
    approach: "Move one pointer by one link and another by two. Inside a cycle the faster pointer gains one position per round until both refer to the same node. A missing next link rules out a cycle.",
    time: 'O(n)', space: 'O(1)',
  },
  'add-two-numbers': {
    goal: "Add two numbers represented as linked lists with the least significant digit first.",
    approach: "Add the two reversed digit lists one column at a time. Split each sum into carry and digit. Keep going after both lists end if a carry remains, as in 99 + 16.",
    time: 'O(max(m, n))', space: 'O(1) beyond the new list',
  },
  'merge-two-sorted-lists': {
    goal: "Combine two sorted linked lists into one sorted chain.",
    approach: "Attach the smaller head to a growing list and advance only that source. When one list ends, attach the other suffix directly. The merge reuses its input nodes.",
    time: 'O(m + n)', space: 'O(1)',
  },
  'copy-list-with-random-pointer': {
    goal: "Copy a linked list so both next and random pointers refer only to nodes in the new list or to null.",
    approach: "Create one clone per original node before assigning links. A second pass resolves both next and random through the map, including pointers to nodes later in the list.",
    time: 'O(n) expected', space: 'O(n)',
  },
  'reverse-linked-list-ii': {
    goal: "Reverse the nodes between two one-based positions while keeping the rest of the list connected.",
    approach: "Stop just before the selected range. Repeatedly move the node after its original first node to the front of the range. Positions 2 through 4 become 4, 3, 2.",
    time: 'O(n)', space: 'O(1)',
  },
  'reverse-nodes-in-k-group': {
    goal: "Reverse each complete group of k nodes and leave a shorter final group in place.",
    approach: "Find a complete group of k nodes before reversing its links toward the following group. If the count falls short, return immediately so the last partial group stays intact.",
    time: 'O(n)', space: 'O(1)',
  },
  'remove-nth-node-from-end-of-list': {
    goal: "Delete the node that is n positions from the end of a linked list.",
    approach: "Give the fast pointer an n-link lead from a dummy head. When it reaches the tail, the slow pointer sits just before the node to remove. This also handles removing the head.",
    time: 'O(L) for L nodes', space: 'O(1)',
  },
  'remove-duplicates-from-sorted-list-ii': {
    goal: "Remove every value that occurs more than once in a sorted linked list, including its first occurrence.",
    approach: "Scan to the end of each equal-value run in the sorted list. Keep the node only for a run of length one. Bypass both copies of 2 and both copies of 4.",
    time: 'O(n)', space: 'O(1)',
  },
  'rotate-list': {
    goal: "Move the last k positions of a linked list to the front, allowing k to exceed the list length.",
    approach: "Measure the list and reduce the shift by its length. Seven steps on five nodes become two. Join the old tail to the head and cut just before the new head.",
    time: 'O(n)', space: 'O(1)',
  },
  'partition-list': {
    goal: "Move nodes smaller than a pivot before the remaining nodes, preserving order within each group.",
    approach: "Detach each node and append it to one of two chains according to the pivot. Joining the smaller chain first keeps the original relative order on both sides.",
    time: 'O(n)', space: 'O(1)',
  },
  'lru-cache': {
    goal: "Design a fixed-capacity cache that evicts the least recently used key when a new key needs space.",
    approach: "A dictionary finds entries while a doubly linked list records recency. Move an accessed entry to the newest end. When capacity is exceeded, unlink the oldest entry and remove its key.",
    time: 'O(1) expected per get or put', space: 'O(c) for capacity c',
  },
  'maximum-depth-of-binary-tree': {
    goal: "Count the nodes on the longest path from the root to a leaf.",
    approach: "An empty subtree has depth zero. Return one plus the larger child depth at each node. The path from 5 through 8 to 7 contributes three levels.",
    time: 'O(n)', space: 'O(h) for height h',
  },
  'same-tree': {
    goal: "Check whether two binary trees have identical shapes and matching values at every position.",
    approach: "Compare nodes in matching positions. Two empty positions match, but a missing node on just one side fails. In the example the right children disagree at 8 and 9.",
    time: 'O(n) for n paired positions', space: 'O(h) for recursion depth h',
  },
  'invert-binary-tree': {
    goal: "Mirror a binary tree by exchanging the left and right subtrees at every node.",
    approach: "Swap the two child references at every node, then invert both resulting subtrees. After 2 moves to the right of 4, its children also exchange positions.",
    time: 'O(n)', space: 'O(h) for height h',
  },
  'symmetric-tree': {
    goal: "Check whether the two sides of a binary tree mirror each other in both structure and values.",
    approach: "Compare the outer pair of children and then the inner pair. Both the values and the missing branches must line up in the mirror. The two threes lie on opposite outer edges.",
    time: 'O(n)', space: 'O(h) for height h',
  },
  'construct-binary-tree-from-preorder-and-inorder-traversal': {
    goal: "Rebuild a binary tree of distinct values from its preorder and inorder traversals.",
    approach: "Read preorder from the front to select each root. Its position in the inorder index map splits the remaining range. Build the left subtree first because preorder visits it next.",
    time: 'O(n) expected', space: 'O(n)',
  },
  'construct-binary-tree-from-inorder-and-postorder-traversal': {
    goal: "Recover a binary tree of distinct values from its inorder and postorder traversals.",
    approach: "Read postorder from the end. The next root partitions the inorder range at its mapped index. Build right before left to match the reversed traversal order.",
    time: 'O(n) expected', space: 'O(n)',
  },
  'populating-next-right-pointers-in-each-node-ii': {
    goal: "Link each node to its immediate neighbor on the right at the same depth, even when the tree has gaps.",
    approach: "Walk a completed level using its next links. Append every nonempty child to a temporary chain for the following level. This connects 4 directly to 7 across the missing children.",
    time: 'O(n)', space: 'O(1)',
  },
  'flatten-binary-tree-to-linked-list': {
    goal: "Turn a binary tree into a right-only chain in preorder, reusing the original nodes.",
    approach: "Find the rightmost node of the left subtree and attach the old right subtree there. Move the left subtree to the right and clear the left link. Following right links now gives preorder.",
    time: 'O(n)', space: 'O(1)',
  },
  'path-sum': {
    goal: "Check whether a path from the root to a leaf adds up to the target.",
    approach: "Subtract each visited value from the target. Accept a zero remainder only at a leaf. The sum 8 is reached at node 3, but that node still has a child.",
    time: 'O(n)', space: 'O(h) for height h',
  },
  'sum-root-to-leaf-numbers': {
    goal: "Treat the digits on each root-to-leaf path as a number and add all those numbers.",
    approach: "Multiply the path prefix by ten before adding the current digit. Return the accumulated number only at a leaf, then sum the branches. The paths here form 495, 491 and 40.",
    time: 'O(n) for bounded arithmetic', space: 'O(h) for height h',
  },
  'binary-tree-maximum-path-sum': {
    goal: "Find the highest sum along any nonempty path of connected nodes without visiting a node twice.",
    approach: "Discard negative child gains. A path through the current node can use both children, but the parent can extend only one branch. Compare the two-sided sum with the global best before returning.",
    time: 'O(n)', space: 'O(h) for height h',
  },
  'binary-search-tree-iterator': {
    goal: "Build an iterator that returns binary search tree values in ascending order on demand.",
    approach: "Stack the left spine so the smallest unvisited key is on top. After popping a node, push the left spine of its right subtree. Each node enters and leaves the stack once.",
    time: 'O(h) setup, O(1) amortized per next', space: 'O(h) for height h',
  },
  'count-complete-tree-nodes': {
    goal: "Count the nodes of a complete binary tree whose last level fills from left to right.",
    approach: "On a complete tree, equal outer heights identify a perfect subtree containing 2ʰ − 1 nodes. Otherwise recurse into both children. Only one child can have an incomplete final level.",
    time: 'O(log² n)', space: 'O(log n)',
  },
  'lowest-common-ancestor-of-a-binary-tree': {
    goal: "Find the deepest node that contains both target nodes in its subtree, allowing a target to be its own ancestor.",
    approach: "Return a target when you reach it. When both subtrees supply a target, their parent is the lowest shared ancestor. In the example nodes 1 and 3 meet at 2.",
    time: 'O(n)', space: 'O(h) for height h',
  },
  'binary-tree-right-side-view': {
    goal: "List the rightmost visible node at each depth of a binary tree.",
    approach: "Process each level from left to right and keep its last value. A deeper node from the left subtree can still appear in the view, as node 5 does here.",
    time: 'O(n)', space: 'O(w) for maximum width w',
  },
  'average-of-levels-in-binary-tree': {
    goal: "Compute the mean of the node values at each depth.",
    approach: "Save the queue length before processing a level. Sum exactly that many values and divide by the saved length. Newly enqueued children contribute to the next average.",
    time: 'O(n)', space: 'O(w) for maximum width w',
  },
  'binary-tree-level-order-traversal': {
    goal: "Group tree values by depth, reading each level from left to right.",
    approach: "Take a snapshot of the queue size and remove exactly that many nodes into one row. Append their children left to right to form the next row.",
    time: 'O(n)', space: 'O(w) for maximum width w',
  },
  'binary-tree-zigzag-level-order-traversal': {
    goal: "Return tree values by level, reversing the reading direction on alternate levels.",
    approach: "Keep the breadth-first queue in its usual order. Alternate the output index between i and width − 1 − i so the next row reads in reverse without changing the traversal.",
    time: 'O(n)', space: 'O(w) for maximum width w',
  },
  'minimum-absolute-difference-in-bst': {
    goal: "Find the smallest absolute difference between two distinct nodes’ values in a binary search tree.",
    approach: "Inorder traversal lists BST keys in ascending order. The closest pair must be adjacent, so compare each key with its predecessor. Here 9 and 10 differ by one.",
    time: 'O(n)', space: 'O(h) for height h',
  },
  'kth-smallest-element-in-a-bst': {
    goal: "Return the value at rank k in the ascending order of a binary search tree.",
    approach: "Push the left spine, pop the smallest remaining node and decrement k. Stop when it reaches zero. The first three visits in the sample are 1, 3 and 4.",
    time: 'O(h + k)', space: 'O(h) for height h',
  },
  'validate-binary-search-tree': {
    goal: "Check whether every node satisfies the strict ordering constraints of a binary search tree.",
    approach: "Pass strict lower and upper bounds down the tree. Node 4 is smaller than its parent 8, but its position in the right subtree of 5 requires it to exceed 5.",
    time: 'O(n)', space: 'O(h) for height h',
  },
  'number-of-islands': {
    goal: "Count groups of land cells connected horizontally or vertically in a grid.",
    approach: "Each unseen land cell starts a new island. Mark neighbors as water when pushing them onto the stack. Only shared edges connect cells, so diagonal land remains separate.",
    time: 'O(rows × columns)', space: 'O(rows × columns)',
  },
  'surrounded-regions': {
    goal: "Capture each region of O cells that has no horizontal or vertical path to the border.",
    approach: "Mark every O connected to a border as safe using a flood fill. Flip the unmarked interior regions to X and restore the safe markers to O.",
    time: 'O(rows × columns)', space: 'O(rows × columns)',
  },
  'clone-graph': {
    goal: "Make a deep copy of a connected graph while preserving cycles and shared neighbors.",
    approach: "Use a breadth-first queue and a map from original nodes to copies. Register a copy before exploring its neighbors so a cycle points back to the existing clone.",
    time: 'O(V + E) expected', space: 'O(V) beyond the clone',
  },
  'evaluate-division': {
    goal: "Use known ratios between variables to answer division queries and identify unknown results.",
    approach: "Store each ratio as a directed edge and its reciprocal as the reverse edge. Multiply weights along a path for each of q queries. Unknown or disconnected variables produce −1.",
    time: 'O(V + E + q(V + E))', space: 'O(V + E)',
  },
  'course-schedule': {
    goal: "Decide whether all courses can be completed given their prerequisites.",
    approach: "Count prerequisites and start with every course whose count is zero. Each completed course frees its outgoing edges. If any courses remain when the queue empties, a cycle prevents completion.",
    time: 'O(V + E)', space: 'O(V + E)',
  },
  'course-schedule-ii': {
    goal: "Produce an order that respects every prerequisite, or return an empty sequence if none exists.",
    approach: "Append each ready course to the order, reducing the remaining requirements of its dependents. Return the order only if every course appears. A partial order signals a cycle.",
    time: 'O(V + E)', space: 'O(V + E)',
  },
  'snakes-and-ladders': {
    goal: "Find the fewest die rolls needed to reach the final square while following snakes and ladders.",
    approach: "Explore board squares by number of rolls. Convert each landing to the alternating row direction, follow at most one jump, then mark the destination seen. The first visit to the goal uses the fewest moves.",
    time: 'O(n²) for side n', space: 'O(n²)',
  },
  'minimum-genetic-mutation': {
    goal: "Find the fewest single-letter mutations between two genes when every new sequence must be in the bank.",
    approach: "Search strings of length L in order of distance from the start. Generate one-character neighbors and remove each accepted string from the N-entry set when it joins the queue. Each candidate takes linear time to copy.",
    time: 'O(NL²) expected', space: 'O(NL + L)',
  },
  'word-ladder': {
    goal: "Find the length of the shortest sequence of words connecting two endpoints by one-letter changes.",
    approach: "For N dictionary words of length L, breadth-first search tries each letter at every position. Remove words on discovery so each enters the queue once. The length counts the starting word too.",
    time: 'O(NL²) expected', space: 'O(NL + L)',
  },
  'implement-trie-prefix-tree': {
    goal: "Store words in a prefix tree that supports exact matches and prefix queries.",
    approach: "Use nested dictionaries for the L characters. The end marker separates complete words from shared prefixes such as ca. The teaching code also builds a prefix string, which can copy earlier characters.",
    time: 'O(L) trie steps, O(L²) with prefix copying', space: 'O(L) per operation',
  },
  'design-add-and-search-words-data-structure': {
    goal: "Build a word dictionary that accepts a dot as a wildcard for any single character.",
    approach: "Follow a literal character down one branch. A dot tries every letter child and succeeds if any path reaches an end marker at pattern length L. A wildcard search can visit all T trie nodes.",
    time: 'O(L) add, O(T) worst-case search', space: 'O(T) storage, O(L) stack',
  },
  'word-search-ii': {
    goal: "Find all dictionary words that can be spelled by moving between adjacent grid cells without reusing a cell.",
    approach: "Build a trie from S dictionary characters. From each cell, follow only existing prefixes up to maximum word length L. Mark and restore cells along the path and remove reported word markers to avoid duplicates.",
    time: 'O(S + rows × columns × 3ᴸ)', space: 'O(S + L)',
  },
  'letter-combinations-of-a-phone-number': {
    goal: "Generate every letter string that a sequence of phone keypad digits can represent.",
    approach: "Choose one possible letter per digit and undo it after exploring the remaining digits. For 23, each of a, b and c pairs with all three letters on key 3.",
    time: 'O(n × 4ⁿ) upper bound', space: 'O(n) beyond output',
  },
  'combinations': {
    goal: "Choose every distinct group of k numbers from 1 through n, ignoring order.",
    approach: "Choose numbers in increasing order to avoid reordering the same set. Stop the loop where too few values would remain to fill the k slots. Copy the path only when it is complete.",
    time: 'O(k × C(n,k)) for positive k', space: 'O(k) beyond output',
  },
  'permutations': {
    goal: "List every ordering of a collection of distinct values.",
    approach: "Choose an unused position for each slot. After saving a full ordering, undo both the last choice and its used flag. With three distinct values this creates six leaves.",
    time: 'O(n × n!)', space: 'O(n) beyond output',
  },
  'combination-sum': {
    goal: "Find all unique combinations of positive candidates that reach a target, allowing repeated use.",
    approach: "Sort the n positive candidates and revisit the same index to allow reuse. Stop a branch when its next value exceeds the remainder. S counts search calls and d is the target divided by the smallest candidate, rounded down.",
    time: 'O(n log n + (n+d)S)', space: 'O(n + d) beyond output',
  },
  'n-queens-ii': {
    goal: "Count the ways to place n queens on an n-by-n board so that no two attack each other.",
    approach: "Place one queen per row. Reject a column if it or either diagonal is occupied. Undo all three claims on return. The four-row board has two complete placements.",
    time: 'O(n × n!) upper bound', space: 'O(n²) including the board',
  },
  'generate-parentheses': {
    goal: "Generate all correctly nested strings containing n pairs of parentheses.",
    approach: "Add an opening parenthesis while any remain. Add a closing one only when an unmatched opening exists. This prevents invalid prefixes and produces five balanced strings for three pairs.",
    time: 'O(n × Cₙ) for Catalan number Cₙ', space: 'O(n) beyond output',
  },
  'word-search': {
    goal: "Check whether a word can be traced through horizontally or vertically adjacent cells without reusing a cell.",
    approach: "Start a search at every possible first letter. Temporarily mark the current cell so the path cannot reuse it, then restore it even when the search succeeds.",
    time: 'O(rows × columns × 3ᴸ) upper bound', space: 'O(L) for word length L',
  },
  'convert-sorted-array-to-binary-search-tree': {
    goal: "Build a height-balanced binary search tree from a sorted array.",
    approach: "Make the midpoint the root and recurse on the two remaining index ranges. The halves differ in size by at most one. Passing indices avoids copying slices of the sorted input.",
    time: 'O(n)', space: 'O(log n) beyond the tree',
  },
  'sort-list': {
    goal: "Sort a linked list into ascending order by reconnecting its nodes.",
    approach: "Use slow and fast pointers to cut the list into halves. Sort each half recursively, then relink the smaller heads first. Every merge level touches at most n nodes.",
    time: 'O(n log n)', space: 'O(log n) call stack',
  },
  'construct-quad-tree': {
    goal: "Represent a square binary grid as a tree whose leaves describe uniform regions.",
    approach: "Scan the current square for uniformity. A uniform block becomes a leaf. Otherwise build four quadrants recursively. Each depth can inspect the entire grid.",
    time: 'O(n² log n) worst case for side n', space: 'O(log n) beyond output',
  },
  'merge-k-sorted-lists': {
    goal: "Combine k sorted linked lists into a single sorted list.",
    approach: "Merge adjacent pairs of sorted lists, carrying any unpaired list into the next round. Each round roughly halves the k lists and relinks at most N total nodes.",
    time: 'O(k + N log(k+1))', space: 'O(k) beyond the lists',
  },
  'maximum-subarray': {
    goal: "Find the largest sum of a nonempty contiguous segment of an array.",
    approach: "Kadane’s algorithm compares extending the current subarray with starting again at the next value. Track the best sum separately. The segment [4, −1, 2, 1] reaches 6.",
    time: 'O(n)', space: 'O(1)',
  },
  'maximum-sum-circular-subarray': {
    goal: "Find the largest sum of a nonempty segment that may wrap around the ends of a circular array.",
    approach: "Track both the largest and smallest contiguous sums. Removing the smallest segment gives a wrapping candidate. If all values are negative, take the best single value to avoid an empty answer.",
    time: 'O(n)', space: 'O(n) for the input slice',
  },
  'search-insert-position': {
    goal: "Find a target’s index or the position where it belongs in a sorted array.",
    approach: "Find the first position whose value is at least the target. Keep that position in the search when the middle value is large enough. If the target exceeds everything, the result is n.",
    time: 'O(log n)', space: 'O(1)',
  },
  'search-a-2d-matrix': {
    goal: "Locate a target in a matrix whose rows form one ascending sequence when read in order.",
    approach: "Treat the globally ordered matrix as a sorted sequence. Divide each midpoint by the column count to recover its row and column. This avoids allocating a flattened array.",
    time: 'O(log(rows × columns))', space: 'O(1)',
  },
  'find-peak-element': {
    goal: "Find any position whose value exceeds its neighbors, treating values outside the array as negative infinity.",
    approach: "Compare the midpoint with its right neighbor. An uphill slope guarantees a peak farther right. On a downhill slope, retain the midpoint as a possible answer.",
    time: 'O(log n)', space: 'O(1)',
  },
  'search-in-rotated-sorted-array': {
    goal: "Return the index of a target in a rotated sorted array of distinct values, or −1 if missing.",
    approach: "At least one half of a rotated sorted array is ordered. Identify that half and test whether the target lies inside its bounds before discarding either side.",
    time: 'O(log n) for distinct keys', space: 'O(1)',
  },
  'find-first-and-last-position-of-element-in-sorted-array': {
    goal: "Find both endpoints of a target’s run in a sorted array with duplicates.",
    approach: "Use two boundary searches with different equality rules. Stop the first at the earliest match and move the second past all equal values. Subtract one from the second boundary for the final index.",
    time: 'O(log n)', space: 'O(1)',
  },
  'find-minimum-in-rotated-sorted-array': {
    goal: "Find the smallest value in a sorted array of distinct numbers after rotation.",
    approach: "Compare the midpoint with the rightmost value. If the midpoint is larger, the rotation point lies strictly to its right. Otherwise the midpoint itself may be the minimum.",
    time: 'O(log n) for distinct keys', space: 'O(1)',
  },
  'median-of-two-sorted-arrays': {
    goal: "Compute the median of two sorted arrays as if their values had been merged.",
    approach: "Binary search a cut in the shorter array. The complementary cut keeps half the combined values on the left. Once both left maxima fit before the opposite right minima, read the middle value or average the middle pair.",
    time: 'O(log(min(m, n) + 2))', space: 'O(1)',
  },
  'kth-largest-element-in-an-array': {
    goal: "Find the value at rank k when the array is ordered from largest to smallest, counting duplicates.",
    approach: "Push each value onto a min-heap. Whenever it grows past k, remove the smallest. At the end, the root is the smallest of the k largest values.",
    time: 'O(n log(k+1))', space: 'O(k)',
  },
  'ipo': {
    goal: "Choose at most k affordable projects to maximize final capital as each completed project adds its profit.",
    approach: "Sort projects by required capital. Add affordable profits to a heap as negative values so the largest profit comes out first. Each choice may unlock more projects, and no project is chosen twice.",
    time: 'O(n log n)', space: 'O(n)',
  },
  'find-k-pairs-with-smallest-sums': {
    goal: "Select the k pairs with the lowest sums, taking one value from each of two sorted arrays.",
    approach: "Each first-array value defines a sorted row of pair sums. Seed the heap with the first pair of each of r rows, where r is the smaller of k and the first array length. Advance only the row just removed.",
    time: 'O(k log(r+1))', space: 'O(r) beyond output',
  },
  'find-median-from-data-stream': {
    goal: "Maintain the median as new values arrive in a stream.",
    approach: "Use a max-heap for the lower half and a min-heap for the upper half. Balance them so the lower half can hold one extra value. Their roots give the middle pair or the single middle value.",
    time: 'O(log n) insert, O(1) median', space: 'O(n)',
  },
  'add-binary': {
    goal: "Add two strings of binary digits and return the sum in binary.",
    approach: "Read both binary strings from right to left. Divide each column total by two to obtain the carry and output bit. Reverse the collected bits after processing the final carry.",
    time: 'O(m + n)', space: 'O(m + n)',
  },
  'reverse-bits': {
    goal: "Reverse all 32 positions of an unsigned integer, including its leading zeros.",
    approach: "Read the lowest bit, shift the partial result left and append that bit. Continue for all 32 positions so leading zeroes in the input become trailing zeroes in the result.",
    time: 'O(32) fixed steps', space: 'O(1)',
  },
  'number-of-1-bits': {
    goal: "Count how many bits are set to one in the binary representation of an unsigned integer.",
    approach: "Subtracting one flips the lowest set bit and all bits below it. AND with the previous value clears exactly that set bit. Count the rounds until zero.",
    time: 'O(k) for k set bits', space: 'O(1) for a fixed word',
  },
  'single-number': {
    goal: "Find the only unpaired number when every other number occurs exactly twice.",
    approach: "XOR cancels equal pairs and preserves the remaining value regardless of order. With 5 and 2 each appearing twice, only 6 remains.",
    time: 'O(n)', space: 'O(1)',
  },
  'single-number-ii': {
    goal: "Identify the number that appears once when all other values appear three times.",
    approach: "Two bit masks track which bit counts are one or two modulo three. A third occurrence clears both masks at that bit. The ones mask retains the unique value.",
    time: 'O(n)', space: 'O(1) for fixed-width values',
  },
  'bitwise-and-of-numbers-range': {
    goal: "Compute the bitwise AND of every integer in an inclusive range.",
    approach: "Shift both endpoints right until their prefixes match. Every discarded position takes a zero somewhere in the interval. Shift the common prefix back to restore the bit positions.",
    time: 'O(b) for b bits', space: 'O(1) for fixed-width values',
  },
  'palindrome-number': {
    goal: "Check whether an integer’s decimal digits read the same forward and backward.",
    approach: "Move digits from the end into a reversed half until it catches the remaining number. For odd lengths discard the extra middle digit before comparing the halves.",
    time: 'O(d) for d digits', space: 'O(1) numeric variables',
  },
  'plus-one': {
    goal: "Increment a nonnegative integer stored as an array of digits, most significant digit first.",
    approach: "Carry from the last digit, replacing each trailing 9 with zero. Stop at the first smaller digit. If the carry survives every position, prepend a new 1.",
    time: 'O(n)', space: 'O(1) beyond output',
  },
  'factorial-trailing-zeroes': {
    goal: "Count how many zeros follow the last nonzero digit of n factorial.",
    approach: "Count factors of five in the factorial. Multiples of 25 contribute a second five, multiples of 125 a third, and so on. For 30 the counts are 6 and 1.",
    time: 'O(log₅ n)', space: 'O(1)',
  },
  'sqrtx': {
    goal: "Return the integer part of the square root of a nonnegative number.",
    approach: "Search for the largest integer whose square fits within n. Comparing the midpoint with n divided by that midpoint avoids squaring. Keep the latest feasible value while trying larger ones.",
    time: 'O(log n)', space: 'O(1)',
  },
  'powx-n': {
    goal: "Raise a base to an integer power, including negative exponents.",
    approach: "For a negative exponent take the reciprocal first. Square the base while halving the exponent, multiplying into the answer whenever the current exponent is odd.",
    time: 'O(log(abs(n) + 1))', space: 'O(1)',
  },
  'max-points-on-a-line': {
    goal: "Find the greatest number of given points lying on a single straight line.",
    approach: "Anchor each point and count equal directions to later points. Reduce coordinate differences by their greatest common divisor and normalize signs so opposite directions share a line. D bounds the coordinate differences.",
    time: 'O(n² log(D+2))', space: 'O(n) for bounded coordinates',
  },
  'climbing-stairs': {
    goal: "Count the ways to climb n stairs when each move covers one or two steps.",
    approach: "A final stride of one or two steps reaches the current stair from one of the two preceding stairs. Keep only those two counts and advance them together.",
    time: 'O(n)', space: 'O(1) numeric variables',
  },
  'house-robber': {
    goal: "Maximize the sum of chosen house values without choosing adjacent houses.",
    approach: "Track two choices after every house. Taking its value requires having skipped the previous house. Skipping it preserves the better previous choice. The final answer is the better state.",
    time: 'O(n)', space: 'O(1)',
  },
  'word-break': {
    goal: "Decide whether a string can be split into dictionary words, allowing reuse.",
    approach: "Mark the empty prefix reachable. For each ending position in an n-character string, try words that follow a reachable prefix. The final s in dryruns cannot be covered by this dictionary.",
    time: 'O(nS) for S total dictionary characters', space: 'O(n)',
  },
  'coin-change': {
    goal: "Find the fewest coins needed to make an exact amount with unlimited copies of each denomination.",
    approach: "Start with zero coins for amount zero. For every amount, try each denomination as the last coin and improve the minimum. A value still marked impossible means no combination fits.",
    time: 'O(kA) for k coins and amount A', space: 'O(A)',
  },
  'longest-increasing-subsequence': {
    goal: "Find the length of the longest strictly increasing sequence obtainable by deleting elements.",
    approach: "Keep the smallest known tail for each increasing length. Binary search for the first tail at least as large as the new value. Replacing a tail leaves more room for a future extension.",
    time: 'O(n log n)', space: 'O(n)',
  },
  'triangle': {
    goal: "Find the lowest path sum from the top of a triangle to its base using adjacent entries in each next row.",
    approach: "Copy the bottom row. Move upward, adding each cell to the cheaper of its two children. Updating left to right keeps the next child intact for the following comparison.",
    time: 'O(r²) for r rows', space: 'O(r)',
  },
  'minimum-path-sum': {
    goal: "Find the least costly route across a grid from top left to bottom right using only right and down moves.",
    approach: "Replace each cost with the cheapest total to reach that cell from above or left. The first row and column have only one predecessor. The destination now contains the minimum sum.",
    time: 'O(rows × columns)', space: 'O(1) in place',
  },
  'unique-paths-ii': {
    goal: "Count paths through a grid that move only right or down and avoid blocked cells.",
    approach: "Give each obstacle zero paths. For every other cell, add the counts arriving from above and left. The central obstacle leaves two ways around the example grid.",
    time: 'O(rows × columns)', space: 'O(rows × columns)',
  },
  'longest-palindromic-substring': {
    goal: "Find the longest contiguous part of a string that reads the same in both directions.",
    approach: "Expand around each character and each gap to cover both odd and even lengths. In cabbad the gap between the two b characters yields abba. Save a slice only when the best length grows.",
    time: 'O(n²)', space: 'O(n) for substring copies',
  },
  'interleaving-string': {
    goal: "Decide whether two strings can be woven into a target while preserving the order of each source.",
    approach: "A cell records whether prefixes of the two strings can form the corresponding target prefix. Check whether the next letter can come from either source while preserving each source’s order.",
    time: 'O((m+1)(n+1))', space: 'O((m+1)(n+1))',
  },
  'edit-distance': {
    goal: "Find the minimum number of single-character insertions, deletions and replacements needed to transform one word into another.",
    approach: "Store the cost of changing each prefix into another. Matching letters reuse the diagonal. Otherwise add one to the cheapest deletion, insertion or replacement. Changing cat to cute takes two edits.",
    time: 'O((m+1)(n+1))', space: 'O((m+1)(n+1))',
  },
  'best-time-to-buy-and-sell-stock-iii': {
    goal: "Maximize trading profit with at most two completed purchases and sales, holding one share at a time.",
    approach: "Track the best balance after each of two purchases and two sales. Update from the second sale backwards so each decision reads the preceding day’s balance.",
    time: 'O(n)', space: 'O(1)',
  },
  'best-time-to-buy-and-sell-stock-iv': {
    goal: "Find the greatest profit possible with at most k non-overlapping stock trades.",
    approach: "Track holding and sold balances for each transaction count up to k. Iterate counts backwards each day. When the limit permits every profitable rise, sum positive differences directly.",
    time: 'O(nk) bounded, O(n) unlimited', space: 'O(k) bounded, O(1) unlimited',
  },
  'maximal-square': {
    goal: "Find the area of the largest square containing only ones in a binary matrix.",
    approach: "Store the side length of the largest all-ones square ending at each cell. A 1 extends the smallest of its top, left and diagonal neighbors. Square the longest side to return the area.",
    time: 'O(rows × columns)', space: 'O(rows × columns)',
  },
};