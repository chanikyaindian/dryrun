export type Example = { id: string; title: string; code: string; output: string };

export type Foundation = Example & {
  concept: string; task: string; takeaway: string;
};

export type Pattern = Example & {
  signal: string; use: string; demo: string; problem: string; explanation: [string, string, string];
  cells: string[];
  trace: [string, string, string][];
  time: string; space: string; reasoning: string;
  practice: [problemNumber: number, hint: string][];
};

export const foundations: Foundation[] = [
  {
    id: "values",
    title: "Values and variables",
    concept: "Python runs instructions from top to bottom. A variable gives a value a name. With =, Python computes the right side first and then binds the name on the left. print displays the result. A # starts a comment.",
    task: "Start a game at 3 points. Collect a bonus, then check whether you reached 5.",
    code: `score = 3
bonus = 2
score = score + bonus
print(score)
print(score >= 5)`,
    output: "5\nTrue",
    takeaway: "Read score = score + bonus as an update. Use == when you want to ask whether two values are equal.",
  },
  {
    id: "types",
    title: "Types, conversion and arithmetic",
    concept: "An int is a whole number, a float can have a fractional part, a str is text and a bool is True or False. None represents an absent value. input() reads a line of text. Convert numeric text with int before adding.",
    task: "Split 17 items into boxes of 5. The operators // and % give the whole boxes and the remainder.",
    code: `items = int("17")
size = 5
print(items // size, items % size)
print(items / size)
print(2 ** 3, abs(-4))`,
    output: "3 2\n3.4\n8 4",
    takeaway: "The / operator returns a float. For negative numbers // rounds down, so -3 // 2 is -2. Use ** for powers.",
  },
  {
    id: "conditions",
    title: "Conditions and Boolean logic",
    concept: "An if statement chooses a branch. Write a colon at the end and indent the body by four spaces. elif tries another condition if earlier tests failed. else handles what remains. Use and, or and not to combine conditions.",
    task: "Reject an invalid score before assigning a grade.",
    code: `score = 78
if not 0 <= score <= 100:
    print("Invalid")
elif score >= 60:
    print("Pass")
else:
    print("Retry")`,
    output: "Pass",
    takeaway: "Zero, None and empty containers are false in a condition. Check x is None if 0 is also a valid answer.",
  },
  {
    id: "strings",
    title: "Strings, indexing and slicing",
    concept: "A string is an ordered sequence of characters. Positions start at 0. Index -1 means the last position. A slice s[start:stop] includes start and excludes stop. A third value gives the step. A step of -1 reads toward the start.",
    task: "Clean a line, split it into words and join them with a new separator.",
    code: `text = "  Red Blue  ".strip().lower()
words = text.split()
print(text[0], text[-1])
print(text[:3], text[2::-1])
print("-".join(words))`,
    output: "r e\nred der\nred-blue",
    takeaway: "Strings are immutable. lower() returns a new string. Building a list of pieces and using join avoids repeatedly copying a growing string.",
  },
  {
    id: "lists",
    title: "Lists, updates and copying",
    concept: "Python lists play the role of resizable arrays. Read an item by index, overwrite it, append to the end or pop the last item. The length of a list is len(a). The last valid nonnegative index is len(a) - 1.",
    task: "Compare assigning another name to the same list with making a shallow copy.",
    code: `a = [8, 3, 6]
alias = a
copy = a.copy()
alias[1] = 4
a.append(9)
print(a.pop())
print(a, copy)`,
    output: "9\n[8, 4, 6] [8, 3, 6]",
    takeaway: "alias and a refer to the same list. A shallow copy separates the outer lists, but nested objects can still be shared.",
  },
  {
    id: "loops",
    title: "Loops, ranges and running totals",
    concept: "A for loop visits items in order. enumerate supplies both the index and the value. range(start, stop, step) generates integers up to, but excluding, stop. A while loop repeats as long as its condition is true.",
    task: "Skip negative scores with continue. Stop completely at a zero with break. += adds to the existing total.",
    code: `scores = [3, -1, 5, 0, 9]
total = 0
for i, x in enumerate(scores):
    if x == 0:
        break
    if x < 0:
        continue
    total += x
print(total)
print(list(range(4, 0, -1)))`,
    output: "8\n[4, 3, 2, 1]",
    takeaway: "Before each iteration, total holds the sum of the accepted scores so far. A fact like this that stays true at a fixed point in a loop is called an invariant.",
  },
  {
    id: "functions",
    title: "Functions, scope and return",
    concept: "Use def to name a block of code. A parameter receives an input when you call the function. Local variables belong to that call. return hands back a result and ends the call. A function that reaches the end without returning a value gives None.",
    task: "Find the first position that reaches a threshold. Move the index on every unsuccessful check.",
    code: `def first_at_least(nums, target=5):
    i = 0
    while i < len(nums):
        if nums[i] >= target:
            return i
        i += 1
    return -1

print(first_at_least([2, 8, 9]))
print(first_at_least([], 3))`,
    output: "1\n-1",
    takeaway: "Keep the failure return outside the loop so the search checks every candidate. Use None instead of a shared mutable list as a default argument.",
  },
  {
    id: "tuples",
    title: "Tuples, unpacking and swapping",
    concept: "A tuple groups values in fixed positions. You can unpack a pair into two names or use a tuple of integers as a dictionary key. zip pairs items at matching positions and stops at the shorter input.",
    task: "Store a grid location as a pair. Swap coordinates without losing either original value.",
    code: `point = (2, 5)
row, col = point
row, col = col, row
print(row, col)
for name, score in zip(["A", "B"], [3, 7]):
    print(name, score)`,
    output: "5 2\nA 3\nB 7",
    takeaway: "A tuple cannot have its positions reassigned. A single-item tuple needs a comma, as in (5,).",
  },
  {
    id: "maps",
    title: "Dictionaries and sets",
    concept: "A dictionary stores a value for each unique key. A set stores unique members. Use in to test whether a key or member exists. Keys must be hashable, meaning Python needs a stable hash to find them again. Strings, integers and tuples of integers work.",
    task: "Use a set to remember visitors and a dictionary to store their first positions.",
    code: `seen = set()
first = {}
for i, name in enumerate(["Bo", "Ali", "Bo"]):
    if name not in seen:
        seen.add(name)
        first[name] = i
print(len(seen), first["Bo"])
print(first.get("Kai", -1))`,
    output: "2 0\n-1",
    takeaway: "{} creates a dictionary. Use set() for an empty set. Reading a missing key with brackets raises KeyError. get lets you supply a fallback.",
  },
  {
    id: "matrices",
    title: "Comprehensions and matrices",
    concept: "A list comprehension builds one value per input, optionally filtered by a condition. A matrix is a list of rows. grid[r][c] reads row r and then column c.",
    task: "Create independent rows so writing to row 0 leaves row 1 untouched.",
    code: `evens = [x * x for x in range(6) if x % 2 == 0]
grid = [[0] * 3 for _ in range(2)]
grid[0][1] = 7
print(evens)
print(grid)`,
    output: "[0, 4, 16]\n[[0, 7, 0], [0, 0, 0]]",
    takeaway: "Writing [[0] * 3] * 2 repeats a reference to one row. The comprehension creates a fresh row each time. The name _ signals an unused loop variable.",
  },
  {
    id: "sorting-basics",
    title: "Sorting and useful built-ins",
    concept: "sorted returns a new list. list.sort changes the existing list and returns None. Pass a key function to choose what to compare. A lambda is a short unnamed function. Python’s sort keeps equal keys in their original relative order.",
    task: "Rank pairs by score, highest first. Summarize the scores without another manual loop.",
    code: `players = [("A", 3), ("B", 7), ("C", 3)]
ranked = sorted(players, key=lambda p: p[1], reverse=True)
scores = [p[1] for p in ranked]
print(ranked)
print(min(scores), max(scores), sum(scores))
print(all(x > 0 for x in scores))`,
    output: "[('B', 7), ('A', 3), ('C', 3)]\n3 7 13\nTrue",
    takeaway: "all stops at the first false value. any stops at the first true one. The expression inside all generates values as needed.",
  },
  {
    id: "collections",
    title: "Stacks, queues and standard tools",
    concept: "A stack takes the newest item first and a queue takes the oldest. Use a list as a stack and collections.deque for a queue. from … import brings specific tools into your program. Counter counts occurrences and defaultdict creates a value for a new key on first access.",
    task: "Take the same two items out in different orders.",
    code: `from collections import deque, Counter, defaultdict

stack = ["A", "B"]
queue = deque(stack)
print(stack.pop(), queue.popleft())
print(Counter("banana")["a"])
groups = defaultdict(list)
groups[2].append("hi")
print(groups[2])`,
    output: "B A\n3\n['hi']",
    takeaway: "Removing index 0 from a list shifts every item after it. A deque can remove from either end in constant time.",
  },
  {
    id: "nodes",
    title: "Classes, references and nodes",
    concept: "A class defines a new kind of object. Python calls __init__ when a new instance is created. self means the instance being initialized. Fields such as self.next can point to another object. A chain of these nodes is a linked list.",
    task: "Build two linked nodes, then walk from the head to the end.",
    code: `class Node:
    def __init__(self, value, next_node=None):
        self.value = value
        self.next = next_node

head = Node(3, Node(8))
cur = head
while cur is not None:
    print(cur.value)
    cur = cur.next`,
    output: "3\n8",
    takeaway: "Use is to ask whether two names point to the very same node. Two different nodes can have equal values. A binary tree node has two links, usually called left and right.",
  },
  {
    id: "call-stack",
    title: "The call stack and recursion",
    concept: "When one function calls another, Python pauses the caller and remembers where to return. These waiting calls form a stack. Recursion means a function calls itself on a smaller input.",
    task: "Add the first three positive integers. The base case ends the chain of calls at zero.",
    code: `def total(n):
    if n == 0:
        return 0
    return n + total(n - 1)

print(total(3))`,
    output: "6",
    takeaway: "The waiting expressions unwind as 1 + 0, then 2 + 1, then 3 + 3. Each call uses stack space. Use a loop or explicit stack for very deep inputs.",
  },
  {
    id: "complexity",
    title: "Big O and testing edge cases",
    concept: "Big O describes how work or memory grows with input size n. An indexed lookup is O(1). A scan is O(n). Repeatedly halving the remaining input is O(log n). Checking every pair takes O(n²). Auxiliary space counts extra storage used while solving the problem.",
    task: "Return the largest number using one scan and one running value. An assertion raises an error if its condition is false.",
    code: `def largest(nums):
    if not nums:
        return None
    best = nums[0]
    for x in nums:
        best = max(best, x)
    return best

assert largest([]) is None
assert largest([-8, -3, -3]) == -3
print(largest([4]))`,
    output: "4",
    takeaway: "Starting at 0 would fail on all-negative inputs. Before moving on, predict the result for an empty list, one element, duplicate values and negative numbers. This scan uses O(n) time and O(1) extra space.",
  },
];

export const patterns: Pattern[] = [
  {
    id: "hashing",
    title: "Hashing / Frequency Map",
    signal: "A frequency map is a dictionary that answers “How many times have I seen this?” Each different value gets its own counter.",
    use: "Use a set if you only need to know whether something appeared. Use a frequency map for duplicates, letter counts or comparing the contents of two words.",
    demo: "Which letter in “swiss” appears just once and comes first? Watch the counters, then follow the second pass.",
    problem: "Write first_unique(text). Return the first character that appears exactly once, or None if every character repeats.",
    explanation: [
      "Start with an empty dictionary. For each ch, counts.get(ch, 0) reads its old count or starts it at zero. Add one and store the result.",
      "Finish counting before choosing a winner. The first s looks unique until the last two letters bring its count to three.",
      "Read the original word again. Both w and i have count 1, but w comes first. If no count is 1, the loop ends and the function returns None.",
    ],
    cells: ["s","w","i","s","s"],
    trace: [
      ["Read","Counts so far","What changed"],
      ["s","s → 1","Start a new key"],
      ["w, i","s → 1, w → 1, i → 1","Add two keys"],
      ["s, s","s → 3, w → 1, i → 1","Update the existing key"],
      ["Rescan","s → 3, w → 1","Return w"],
    ],
    code: `def first_unique(text):
    counts = {}
    for ch in text:
        counts[ch] = counts.get(ch, 0) + 1
    for ch in text:
        if counts[ch] == 1:
            return ch
    return None

print(first_unique("swiss"))`,
    output: "w",
    time: "O(n) average",
    space: "O(k)",
    reasoning: "Two passes over n characters take linear time on average. The dictionary holds k distinct characters. A long string of just one repeated letter needs only one entry.",
    practice: [
      [242,"Compare two frequency maps."],
      [383,"Spend one available letter at a time."],
      [1,"Store a partner’s index instead of its count."],
      [49,"Group words by a shared key."],
      [128,"Use a set to recognize the start of a sequence."],
    ],
  },
  {
    id: "two-pointers",
    title: "Two Pointers",
    signal: "A pointer here is just an index. With two pointers you can compare a pair of values, then move one index to try a better pair.",
    use: "Use opposite ends for a pair sum in a sorted list. The order tells you which value you can safely rule out. Two pointers can also move together to compare two sequences.",
    demo: "Try to make 11, then 10, from the same sorted numbers. Which end should move when the sum is too large?",
    problem: "Given a sorted list and a target, return two different zero-based indices whose values add to the target. Return an empty list if no pair works.",
    explanation: [
      "Start left at the smallest number and right at the largest. For target 11, the first pair works, so return [0, 4].",
      "For target 10, even the smallest partner makes 10 too large. Move right to 7. Now 1 + 7 is only 8. No smaller partner can help 1, so advance left.",
      "Now 3 + 7 is 10. Return [1, 3]. The condition left < right prevents using the same position twice.",
    ],
    cells: ["1","3","4","7","10"],
    trace: [
      ["Target 10","Sum","Move"],
      ["1 and 10","11","Move right inward"],
      ["1 and 7","8","Move left inward"],
      ["3 and 7","10","Return [1, 3]"],
    ],
    code: `def pair(a, target):
    left, right = 0, len(a) - 1
    while left < right:
        total = a[left] + a[right]
        if total == target:
            return [left, right]
        if total < target:
            left += 1
        else:
            right -= 1
    return []

a = [1, 3, 4, 7, 10]
print(pair(a, 11))
print(pair(a, 10))`,
    output: "[0, 4]\n[1, 3]",
    time: "O(n)",
    space: "O(1)",
    reasoning: "Each move removes one candidate. At most n − 1 moves are needed for a nonempty list, with only two indices and a sum to store. For unsorted input where original positions matter, use a dictionary to look up the missing partner.",
    practice: [
      [125,"Walk inward while skipping punctuation."],
      [392,"Advance through two strings at different times."],
      [167,"Use the sorted order to choose a direction."],
      [11,"Move the shorter boundary."],
      [15,"Fix one number and search for a pair."],
    ],
  },
  {
    id: "sliding-window",
    title: "Sliding Window",
    signal: "A window is a group of neighboring items. Slide it one place at a time and update the answer using only what enters and leaves.",
    use: "Look for consecutive days, a substring, or a fixed number of neighbors. A running sum works especially well because you can undo the outgoing value by subtracting it.",
    demo: "Which three neighboring numbers have the biggest sum? Follow the highlighted window and keep an eye on the best total.",
    problem: "Write best_window(a, k) to return the largest sum of exactly k consecutive values. Return None for an invalid width. Try k = 3 on [2, 1, 5, 1, 3, 2].",
    explanation: [
      "Check that k fits. Add the first k values once. Both total and best begin at 8.",
      "For each new right index, add a[right] and subtract a[right − k]. The first move drops 2 and adds 1. The sum falls to 7.",
      "Keep the larger of best and total after every move. The sums are 8, 7, 9 and 6. Return 9 even though the final sum is smaller.",
    ],
    cells: ["2","1","5","1","3","2"],
    trace: [
      ["Indices","Update","Best"],
      ["0–2","2 + 1 + 5 = 8","8"],
      ["1–3","8 − 2 + 1 = 7","8"],
      ["2–4","7 − 1 + 3 = 9","9"],
      ["3–5","9 − 5 + 2 = 6","9"],
    ],
    code: `def best_window(a, k):
    if not 1 <= k <= len(a):
        return None
    total = sum(a[i] for i in range(k))
    best = total
    for right in range(k, len(a)):
        total += a[right] - a[right - k]
        best = max(best, total)
    return best

print(best_window([2, 1, 5, 1, 3, 2], 3))`,
    output: "9",
    time: "O(n)",
    space: "O(1)",
    reasoning: "The initial sum reads k numbers. Each of the n − k moves takes constant time and stores no copy of the window. Fixed widths work with negative numbers too. A variable width needs a separate rule for when to shrink.",
    practice: [
      [219,"Keep a set of nearby values."],
      [209,"Shrink a positive-sum window while it qualifies."],
      [3,"Move past the last repeated character."],
      [76,"Track whether every required count is met."],
      [30,"Slide one whole word at a time."],
    ],
  },
  {
    id: "prefix-sum",
    title: "Prefix Sum",
    signal: "A prefix sum records how much you have accumulated up to a position. Subtract two running totals to find the sum between them.",
    use: "Use it for many range totals on the same list. For example, daily sales can answer questions about any week once you know the totals up to each day.",
    demo: "Build running totals for [3, 1, 4, 2]. Each box counts how much you have after that many items.",
    problem: "Build a table for [3, 1, 4, 2]. Use it to sum indices 1 through 3, including both ends, without adding the three values again.",
    explanation: [
      "Start prefix with 0. This is the sum before you have read anything. Each append adds the next number to the last total.",
      "Index 3 is the fourth item. To include it, read prefix[4], which holds 10. In general the upper position is right + 1.",
      "Subtract prefix[left] to remove everything before the range. Here 10 − 3 gives 7. A range starting at zero works because prefix[0] is zero.",
    ],
    cells: ["0","3","4","8","10"],
    trace: [
      ["Query","Prefix calculation","Sum"],
      ["Indices 1–3","10 − 3","7"],
      ["Indices 0–2","8 − 0","8"],
      ["Index 2 only","8 − 4","4"],
    ],
    code: `a = [3, 1, 4, 2]
prefix = [0]
for x in a:
    prefix.append(prefix[-1] + x)

def range_sum(left, right):
    return prefix[right + 1] - prefix[left]

print(range_sum(1, 3))`,
    output: "7",
    time: "O(n) build, O(1) per query",
    space: "O(n)",
    reasoning: "Building n + 1 totals costs linear time and space. Each query uses two lookups and one subtraction, regardless of range length. Frequent edits make this table expensive because one change affects every later total.",
    practice: [
      [209,"Binary-search the increasing prefix totals."],
      [53,"Subtract the smallest earlier prefix."],
      [134,"Track the lowest cumulative fuel balance."],
      [918,"Combine a prefix and a suffix for a wrapping interval."],
      [238,"Variation · Build prefix and suffix products instead of sums."],
    ],
  },
  {
    id: "kadane",
    title: "Kadane’s Algorithm",
    signal: "Kadane’s algorithm finds the largest sum of neighboring numbers. At each number, decide whether it helps to keep the stretch immediately before it.",
    use: "Use it when you must pick a nonempty continuous stretch and its length is free to change. For an exact length, a fixed sliding window is a better fit.",
    demo: "Follow the running sum through [3, −5, 4, 2, −1]. Would you carry a total of −2 into the next step?",
    problem: "Return the largest sum of any nonempty contiguous subarray. For an empty list return None. Make sure a list of only negative numbers also works.",
    explanation: [
      "Set ending and best to the first value. Starting at zero would let an empty stretch beat every number in [−7, −2].",
      "Every stretch ending at the current number either starts here or extends a previous stretch. At 4, compare 4 with −2 + 4. Starting over gives the larger sum.",
      "Update best separately. The next 2 takes ending to 6. The final −1 lowers ending to 5, while best stays 6.",
    ],
    cells: ["3","−5","4","2","−1"],
    trace: [
      ["Value","Best ending here","Best anywhere"],
      ["3","3","3"],
      ["−5","max(−5, 3 − 5) = −2","3"],
      ["4","max(4, −2 + 4) = 4","4"],
      ["2","6","6"],
      ["−1","5","6"],
    ],
    code: `def max_sum(a):
    if not a:
        return None
    ending = best = a[0]
    for i in range(1, len(a)):
        ending = max(a[i], ending + a[i])
        best = max(best, ending)
    return best

print(max_sum([3, -5, 4, 2, -1]))`,
    output: "6",
    time: "O(n)",
    space: "O(1)",
    reasoning: "Each of the n values requires only a few comparisons and an addition. Two totals are enough because the next decision only needs the best stretch ending at the previous position.",
    practice: [
      [53,"Track the best sum ending at each position."],
      [121,"Variation · Apply the recurrence to daily price changes, allowing no trade."],
      [918,"Compare the normal and wrapping answers."],
      [124,"Tree extension · Return the best single branch and track a global best path."],
    ],
  },
  {
    id: "binary-search",
    title: "Binary Search",
    signal: "Binary search repeatedly cuts a search range in half. The middle item tells you which half can still contain the boundary you want.",
    use: "Use it on sorted data or when a yes-or-no test changes from false to true just once. Finding the first score that passes is one example.",
    demo: "Find where values first reach 4. Watch how the search range shrinks even when the middle value is already 4.",
    problem: "Write lower_bound(a, target). Return the first index whose value is at least the target in a sorted list, or the list length if all values are smaller.",
    explanation: [
      "Search from lo up to, but excluding, hi. Start hi at the list length. Integer division picks the middle position.",
      "If the middle is below the target, every earlier value is too small too. Move lo to mid + 1. Otherwise move hi to mid, keeping it as a possible answer while looking earlier.",
      "For [1, 3, 4, 4, 9], hi becomes 2, then lo becomes 2. The boundaries meet at the first 4. Returning immediately on equality could miss an earlier duplicate.",
    ],
    cells: ["1","3","4","4","9"],
    trace: [
      ["Bounds before","Middle","Bounds after"],
      ["[0, 5)","2 → 4 qualifies","[0, 2)"],
      ["[0, 2)","1 → 3 is low","[2, 2)"],
      ["lo = hi","Stop","Return 2"],
    ],
    code: `def lower_bound(a, target):
    lo, hi = 0, len(a)
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] < target:
            lo = mid + 1
        else:
            hi = mid
    return lo

print(lower_bound([1, 3, 4, 4, 9], 4))`,
    output: "2",
    time: "O(log n)",
    space: "O(1)",
    reasoning: "Each comparison halves the remaining range. Even 1,024 values need at most 11 comparisons. The iterative version uses a fixed number of indices. If the test flips back and forth, you cannot safely discard a half.",
    practice: [
      [35,"Find the first legal insertion position."],
      [74,"Convert a flat index into a row and column."],
      [34,"Find both edges of a block of equal values."],
      [153,"Keep the half containing the minimum."],
      [33,"Determine which half is sorted before moving."],
    ],
  },
  {
    id: "sorting-intervals",
    title: "Sorting and Intervals",
    signal: "An interval is a start and an end. Sorting intervals by their start puts overlapping ranges next to the range they can extend.",
    use: "Use this to combine covered time, merge overlapping bookings or find gaps. Decide first whether touching endpoints count as overlap.",
    demo: "Watch [7, 9], [1, 4] and [3, 5] move into order. Which two bars share time?",
    problem: "Merge all overlapping closed intervals. Include both endpoints, so [1, 3] and [3, 5] should merge. Return the ranges in start order.",
    explanation: [
      "Sort the pairs. Python compares the first numbers first. The first range [1, 4] starts the result.",
      "Compare each start with the last saved end. Since 3 ≤ 4, extend the end to max(4, 5). Using max also prevents an interval inside a larger one from shortening it.",
      "The next start is 7, beyond 5. Append [7, 9]. Every later start is at least 7, so the earlier range can no longer change.",
    ],
    cells: ["1–4","3–5","7–9"],
    trace: [
      ["Sorted input","Decision","Result so far"],
      ["[1, 4]","Start","[1, 4]"],
      ["[3, 5]","3 ≤ 4, extend","[1, 5]"],
      ["[7, 9]","7 > 5, append","[1, 5], [7, 9]"],
    ],
    code: `def merge(ranges):
    result = []
    for start, end in sorted(ranges):
        if result and start <= result[-1][1]:
            old = result[-1][1]
            result[-1][1] = max(old, end)
        else:
            result.append([start, end])
    return result

print(merge([[7, 9], [1, 4], [3, 5]]))`,
    output: "[[1, 5], [7, 9]]",
    time: "O(n log n)",
    space: "O(n)",
    reasoning: "Sorting n intervals takes O(n log n) time. The merge pass reads them once. Python’s sorted creates a new list, and the result can contain all n intervals. Already sorted input only needs the merge pass.",
    practice: [
      [228,"Group consecutive values into ranges."],
      [88,"Merge two lists that are already ordered."],
      [56,"Sort by start and absorb overlaps."],
      [57,"Split the input into before, overlapping and after."],
      [452,"Sort by end to choose a shared point."],
    ],
  },
  {
    id: "fast-slow-pointers",
    title: "Fast and Slow Pointers",
    signal: "Two pointers follow the same chain at different speeds. In a loop the faster one eventually catches the slower one, even if you never record the path.",
    use: "Use it to detect a cycle when each node leads to at most one next node. The same speed difference can find the midpoint of a chain that ends.",
    demo: "Follow A → B → C → D. The arrow from D leads back to B. Predict where the two pointers will meet.",
    problem: "Given the next node for each label and a starting label, return True if following the links repeats a node. A link to None ends the chain.",
    explanation: [
      "Start both pointers at A. Their initial equality tells you nothing. Check that fast and its next link exist before taking two steps.",
      "Move slow one link and fast two. They land on B and C, then C and B because fast wraps around through D.",
      "On the third round both reach D. Inside a cycle fast gains one position every round, so it must eventually catch slow. Reaching the end instead means there is no cycle.",
    ],
    cells: ["A","B","C","D"],
    trace: [
      ["Round","Slow","Fast"],
      ["Start","A","A"],
      ["1","B","C"],
      ["2","C","B"],
      ["3","D","D"],
    ],
    code: `def has_cycle(link, start):
    slow = fast = start
    while fast is not None and link[fast] is not None:
        slow = link[slow]
        fast = link[link[fast]]
        if slow == fast:
            return True
    return False

links = {"A": "B", "B": "C", "C": "D", "D": "B"}
print(has_cycle(links, "A"))`,
    output: "True",
    time: "O(n)",
    space: "O(1)",
    reasoning: "With n distinct reachable nodes, entering a loop and catching up takes O(n) moves. Only two positions are stored. When using Python node objects, compare their identity with is because different nodes may carry equal values.",
    practice: [
      [141,"Detect a loop by comparing node identities."],
      [202,"Treat each sum of squared digits as the next state."],
      [148,"Find a midpoint before splitting the list."],
      [19,"Variation · Keep a fixed gap between the two runners."],
    ],
  },
  {
    id: "monotonic-stack",
    title: "Stack and Monotonic Stack",
    signal: "A stack removes the last item added first. A monotonic stack also keeps the waiting values in order by removing entries that the new value resolves.",
    use: "Use it for the nearest greater or smaller neighbor, such as the first warmer day after each day. A plain stack is enough for matching brackets.",
    demo: "Read [2, 1, 4, 3] from left to right. Watch how the same 4 answers two waiting questions.",
    problem: "For each position, return the first strictly greater value to its right. Use −1 when no such value exists.",
    explanation: [
      "Start every answer at −1. Push indices so you can write each answer back to its original position. After reading 2 and 1, indices 0 and 1 are waiting.",
      "When 4 arrives, pop index 1 and write 4 there. Compare 4 again with the new top. It beats 2 as well, so write 4 at index 0.",
      "Push the current index after the smaller values are gone. Equal values wait because the comparison is strict. Neither 4 nor 3 finds a larger neighbor.",
    ],
    cells: ["2","1","4","3"],
    trace: [
      ["Read","Stack of indices","Answers"],
      ["2","[0]","—"],
      ["1","[0, 1]","—"],
      ["4","[2]","0 → 4, 1 → 4"],
      ["3","[2, 3]","2 and 3 stay at −1"],
    ],
    code: `def next_greater(a):
    answer = [-1] * len(a)
    stack = []
    for i, x in enumerate(a):
        while stack and a[stack[-1]] < x:
            answer[stack.pop()] = x
        stack.append(i)
    return answer

print(next_greater([2, 1, 4, 3]))`,
    output: "[4, 4, -1, -1]",
    time: "O(n)",
    space: "O(n)",
    reasoning: "Every index is pushed once and popped at most once. That makes the nested loop linear overall. A decreasing list keeps all n indices waiting, which is the worst case for space.",
    practice: [
      [20,"Match each closer to the latest opener."],
      [71,"Undo one directory at a time."],
      [150,"Pop operands in the correct order."],
      [155,"Track an extra stack of minimum values."],
      [42,"Use a monotonic stack to close basins."],
    ],
  },
  {
    id: "heap-top-k",
    title: "Heap / Top K Elements",
    signal: "A min-heap keeps its smallest value at the top. To keep the k largest values, use that top position to identify the weakest candidate you still have.",
    use: "Use a heap when values arrive one by one and you only need a few winners. A full sort is useful when you need the entire ranking.",
    demo: "Keep just two numbers from [5, 1, 8, 3, 7]. Watch which value leaves each time the heap overflows.",
    problem: "Return the kth largest value, counting duplicates separately. Try k = 2. Return None when k is outside the list.",
    explanation: [
      "Push the first two values. Python’s heapq keeps the smallest at heap[0], so the heap starts with 1 at the top and 5 below it.",
      "Push 8. There are now three candidates for two places. Remove the smallest, 1. When 3 arrives, it immediately leaves for the same reason.",
      "Finally 7 replaces 5. The two largest values are 7 and 8. The smaller survivor is the second largest, so return heap[0].",
    ],
    cells: ["5","1","8","3","7"],
    trace: [
      ["Read","Heap after trimming","Removed"],
      ["5, 1","[1, 5]","—"],
      ["8","[5, 8]","1"],
      ["3","[5, 8]","3"],
      ["7","[7, 8]","5"],
    ],
    code: `import heapq

def kth_largest(a, k):
    if not 1 <= k <= len(a):
        return None
    heap = []
    for x in a:
        heapq.heappush(heap, x)
        if len(heap) > k:
            heapq.heappop(heap)
    return heap[0]

print(kth_largest([5, 1, 8, 3, 7], 2))`,
    output: "7",
    time: "O(n log(k + 1))",
    space: "O(k)",
    reasoning: "The heap briefly holds k + 1 entries. Each of the n values needs at most one push and one pop, each costing at most O(log(k + 1)). The heap uses space proportional to k.",
    practice: [
      [215,"Keep a heap bounded by k."],
      [373,"Expand the cheapest pair frontier."],
      [23,"Keep one candidate per linked list."],
      [502,"Pick the highest profit among affordable projects."],
      [295,"Balance two heaps around the median."],
    ],
  },
  {
    id: "dfs",
    title: "Depth-First Search (DFS)",
    signal: "Depth-first search follows one path as far as it can. When it runs out of new neighbors, it returns to the most recent place with a choice left.",
    use: "Use DFS to check reachability, explore a connected region or process a tree one branch at a time. For the fewest moves on an unweighted graph, use BFS.",
    demo: "Start at A and choose B before C. Watch where the search returns after reaching D.",
    problem: "Visit each node reachable from A once. A connects to B and C, and B connects to D. Follow neighbors in the order listed and print the visit order.",
    explanation: [
      "The graph dictionary lists each node’s neighbors. Add A to seen before following any edges. This stops B from sending the search straight back into A.",
      "Calling visit(B) pauses the loop at A. B leads to D. D only leads back to B, which is already marked, so the calls return through B to A.",
      "Resume the loop at A and visit C. The order records first visits only, so it reads A, B, D, C.",
    ],
    cells: ["A","B","C","D"],
    trace: [
      ["Visit","Active calls","Visited in order"],
      ["A","A","A"],
      ["B","A → B","A, B"],
      ["D","A → B → D","A, B, D"],
      ["C","A → C","A, B, D, C"],
    ],
    code: `graph = {"A": ["B", "C"], "B": ["A", "D"],
         "C": ["A"], "D": ["B"]}
seen = set()
order = []

def visit(v):
    if v in seen:
        return
    seen.add(v)
    order.append(v)
    for w in graph[v]:
        visit(w)

visit("A")
print(order)`,
    output: "['A', 'B', 'D', 'C']",
    time: "O(V + E)",
    space: "O(V)",
    reasoning: "For V reachable vertices and E edges, each vertex is explored once and each edge is checked at most twice. The visited set and waiting calls can each grow to V. Use an explicit stack for very deep graphs in Python.",
    practice: [
      [104,"Combine the heights returned by two children."],
      [112,"Carry a remaining sum down a branch."],
      [200,"Flood each unseen island."],
      [133,"Map original nodes to their copies."],
      [207,"Detect a back edge to an active call."],
    ],
  },
  {
    id: "bfs",
    title: "Breadth-First Search (BFS)",
    signal: "Breadth-first search explores in layers. It visits all nodes one move away before those two moves away, then works outward.",
    use: "Use it for the fewest moves when every move costs the same, or for level-by-level tree traversal. Different travel costs can make the shortest route by distance use more edges.",
    demo: "Start at A. Follow the queue as B and C enter the first layer and D enters the next one.",
    problem: "Find the fewest edges from A to D. The undirected edges are A–B, A–C and B–D. Each edge counts as one move.",
    explanation: [
      "Put A in a queue with distance 0. A queue removes the oldest entry first. Python’s deque supports this with popleft().",
      "Remove A and add B and C at distance 1. Record the distance as soon as a node joins the queue. That also prevents a second parent from adding it again.",
      "Remove B and discover D at distance 2. C is already waiting, so it goes before D. Each layer is processed in order, which makes the first distance to D the shortest.",
    ],
    cells: ["A","B","C","D"],
    trace: [
      ["Process","Queue after","New distances"],
      ["Start","[A]","A → 0"],
      ["A","[B, C]","B → 1, C → 1"],
      ["B","[C, D]","D → 2"],
      ["C, then D","[]","No new vertices"],
    ],
    code: `from collections import deque

graph = {"A": ["B", "C"], "B": ["A", "D"],
         "C": ["A"], "D": ["B"]}
q = deque(["A"])
dist = {"A": 0}
while q:
    v = q.popleft()
    for w in graph[v]:
        if w not in dist:
            dist[w] = dist[v] + 1
            q.append(w)
print(dist["D"])`,
    output: "2",
    time: "O(V + E)",
    space: "O(V)",
    reasoning: "For V reachable vertices and E edges, each vertex joins the queue once and each edge is checked at most twice. The distance dictionary and queue together need O(V) space.",
    practice: [
      [637,"Average all values at the same depth."],
      [102,"Process one queue level at a time."],
      [199,"Keep the last visible node per level."],
      [433,"Treat valid mutations as adjacent states."],
      [127,"Search a graph of one-letter changes."],
    ],
  },
  {
    id: "backtracking",
    title: "Recursion and Backtracking",
    signal: "Recursion lets a function call itself on a smaller task. Backtracking uses those calls to try a choice, explore what follows and undo the choice before trying another.",
    use: "Use it when you need to list combinations, arrangements or legal moves. If a partial choice already breaks a rule, you can skip its whole branch.",
    demo: "Build subsets of a and b. Go left to skip a letter or right to take it. The empty set is shown as ∅.",
    problem: "Generate every subset of the letters in “ab”, including the empty subset. Each letter may appear at most once and the original order must stay intact.",
    explanation: [
      "Let i name the next letter and path hold the chosen letters. Calling visit(i + 1) first explores the branch that skips this letter.",
      "Append the letter and call the same function again to explore taking it. Pop the letter on return so the next branch begins with the old path.",
      "At the end of the word, save path.copy(). Saving the changing list itself would make all results change together. The four saved paths are [], [b], [a] and [a, b].",
    ],
    cells: ["∅","b","a","ab"],
    trace: [
      ["Decision for a","Decision for b","Saved copy"],
      ["Skip","Skip","[]"],
      ["Skip","Take","['b']"],
      ["Take","Skip","['a']"],
      ["Take","Take","['a', 'b']"],
    ],
    code: `letters = "ab"
out, path = [], []

def visit(i):
    if i == len(letters):
        out.append(path.copy())
        return
    visit(i + 1)
    path.append(letters[i])
    visit(i + 1)
    path.pop()

visit(0)
print(out)`,
    output: "[[], ['b'], ['a'], ['a', 'b']]",
    time: "O(n × 2ⁿ)",
    space: "O(n) beyond output",
    reasoning: "Each of n letters doubles the choices, giving 2ⁿ subsets. Copying them takes O(n × 2ⁿ) total time. The active path and recursive calls use O(n) space, excluding the saved results.",
    practice: [
      [77,"Choose only later indices to avoid duplicate combinations."],
      [17,"Pick one letter per digit."],
      [46,"Track used elements at each depth."],
      [39,"Prune branches that exceed the remaining target."],
      [79,"Restore a board cell when leaving a path."],
    ],
  },
  {
    id: "greedy",
    title: "Greedy",
    signal: "A greedy algorithm makes one choice at a time and keeps it. The key is finding a rule that leaves an equally good solution possible after each choice.",
    use: "Use it when you can explain why the local choice is safe. For maximizing the number of meetings, finishing earlier leaves room for every meeting that would fit after a later finish.",
    demo: "Compare the long meeting [2, 5] with the shorter meetings around it. Watch which finish time leaves the most room.",
    problem: "Schedule as many meetings as possible from [1, 3], [2, 5], [3, 4] and [4, 6]. A meeting may start exactly when another ends.",
    explanation: [
      "Sort by the second number of each pair, the finish time. Starting end at negative infinity allows the first meeting to start at any time.",
      "Take [1, 3] and then [3, 4]. Skip [2, 5] because its start comes before the current end of 4. Take [4, 6] for a total of three.",
      "Why is the first choice safe? Replace the first meeting in any best schedule with the one that ends earliest. Every later meeting still fits. Repeat this argument for the remaining time.",
    ],
    cells: ["1–3","2–5","3–4","4–6"],
    trace: [
      ["By finish time","Choice","Free from"],
      ["[1, 3]","Take","3"],
      ["[3, 4]","Take","4"],
      ["[2, 5]","Skip","4"],
      ["[4, 6]","Take","6"],
    ],
    code: `def schedule(meetings):
    chosen = []
    end = float("-inf")
    for a, b in sorted(meetings, key=lambda p: p[1]):
        if a >= end:
            chosen.append((a, b))
            end = b
    return chosen

print(schedule([(1, 3), (2, 5), (3, 4), (4, 6)]))`,
    output: "[(1, 3), (3, 4), (4, 6)]",
    time: "O(n log n)",
    space: "O(n)",
    reasoning: "Sorting n meetings costs O(n log n) time. The scan is linear and the sorted list uses O(n) space. If meetings pay different amounts and you want maximum income, the earliest finish alone cannot guarantee the best result.",
    practice: [
      [122,"Accumulate profitable upward changes."],
      [55,"Track the farthest reachable position."],
      [45,"Choose the next reachable boundary."],
      [452,"Choose the earliest possible ending coordinate."],
      [134,"Eliminate a failing group of start positions."],
    ],
  },
  {
    id: "dynamic-programming",
    title: "Dynamic Programming",
    signal: "Dynamic programming solves smaller problems once and saves their answers. It builds larger answers from those saved results.",
    use: "Use it when different choices lead to the same smaller question. For example, several routes to the top of a staircase can pass through the same lower stair.",
    demo: "Climb five stairs, moving one or two at a time. Each box shows the number of ways to reach that stair. Watch the two counts used to fill the next box.",
    problem: "Write climb(n) to count distinct ways to climb n stairs using moves of one or two. Count different orders as different paths. What does climb(5) return?",
    explanation: [
      "Let dp[i] mean the number of ways to reach stair i. There is one way to stay at stair zero, taking no moves, and one way to reach stair one.",
      "A path to stair i must end with a single step from i − 1 or a double step from i − 2. These endings cannot overlap, so add the two counts.",
      "Fill the table from left to right. At stair 5, the three ways to reach stair 3 and the five ways to reach stair 4 give eight ways in total.",
    ],
    cells: ["1","1","2","3","5","8"],
    trace: [
      ["Stair","Previous counts","Ways"],
      ["0 and 1","Base cases","1 each"],
      ["2","1 + 1","2"],
      ["3","2 + 1","3"],
      ["4","3 + 2","5"],
      ["5","5 + 3","8"],
    ],
    code: `def climb(n):
    if n < 0:
        return 0
    dp = [1, 1]
    for i in range(2, n + 1):
        dp.append(dp[i - 1] + dp[i - 2])
    return dp[n]

print(climb(5))`,
    output: "8",
    time: "O(n) additions",
    space: "O(n) stored counts",
    reasoning: "Each new stair needs one addition, so the table takes O(n) additions and stores n + 1 counts for n ≥ 1. If you only need the final answer, keep the two most recent counts and replace the older one at each step.",
    practice: [
      [70,"Define the count for a single stair."],
      [198,"Compare taking a house with skipping it."],
      [64,"Choose the cheaper of two predecessor cells."],
      [322,"Minimize over valid last coins."],
      [72,"Compare three ways to transform string prefixes."],
    ],
  },
];

export function courseDocument(key: string) {
  const item = [...foundations, ...patterns].find(example => 'course:' + example.id === key);
  return item && { key, title: item.title, code: item.code };
}
