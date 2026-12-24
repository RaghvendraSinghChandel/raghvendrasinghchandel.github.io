// Code lines end in " @tag". A step names a tag, and the page marks those lines in whichever language is shown.
export const PATTERNS = {
  two: { name: 'Two pointers', when: 'You compare or swap from both ends, or rewrite a list in place.' },
  count: { name: 'Count in a map', when: 'The question says “how many times”, “only once” or “the same letters”.' },
  seen: { name: 'Remember what you saw', when: 'You need to know whether a value came earlier, such as a duplicate or a matching pair.' },
  pass: { name: 'One pass, few variables', when: 'The answer is one value, such as the largest or the missing one, and you can update it as you go.' },
  stack: { name: 'Stack', when: 'Things are nested, and the last one opened must close first.' },
  window: { name: 'Sliding window', when: 'You want the longest or shortest stretch of neighbours that follows a rule.' },
};
const recorder = () => { const steps = []; return [steps, (tag, note, cells, o = {}) => steps.push({ tag, note, cells: cells.map(String), marks: o.marks || {}, on: o.on || [], done: o.done || [], vars: o.vars || {} })]; };
const show = m => [...m].map(([k, v]) => `${k === ' ' ? 'space' : k}: ${v}`).join(', ') || 'empty', q = s => `“${s}”`, range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
const text = (label, value) => ({ label, value, type: 'text' }), nums = value => ({ label: 'Numbers, separated by commas', value, type: 'numbers' });
export const PROBLEMS = [
  { id: 'reverse', fn: 'reverse', name: 'Reverse a string', pattern: 'two', ask: 'Turn “selenium” into “muineles” without using a built-in reverse.', idea: 'Swap the first and last letters, then move both pointers inwards until they meet.', cost: 'Time O(n), space O(n) for the copy of the text', input: [text('Text', 'tester')],
    java: `static String reverse(String text) {
    char[] c = text.toCharArray(); @start
    int left = 0, right = c.length - 1; @start
    while (left < right) { @check
        char keep = c[left]; @swap
        c[left] = c[right]; @swap
        c[right] = keep; @swap
        left++; @swap
        right--; @swap
    }
    return new String(c); @end
}`, python: `def reverse(text):
    c = list(text) @start
    left, right = 0, len(c) - 1 @start
    while left < right: @check
        c[left], c[right] = c[right], c[left] @swap
        left += 1 @swap
        right -= 1 @swap
    return "".join(c) @end`, javascript: `function reverse(text) {
  const c = [...text]; @start
  let left = 0, right = c.length - 1; @start
  while (left < right) { @check
    [c[left], c[right]] = [c[right], c[left]]; @swap
    left++; @swap
    right--; @swap
  }
  return c.join(''); @end
}`,
    run(t) { const [steps, s] = recorder(), c = [...t]; let l = 0, r = c.length - 1; const done = () => [...range(0, l - 1), ...range(r + 1, c.length - 1)], m = () => c.length ? { left: l, right: r } : {};
      s('start', 'Put one pointer at each end.', c, { marks: m(), vars: { left: l, right: r } });
      while (l < r) { s('check', `left (${l}) is before right (${r}), so there is a pair to swap.`, c, { marks: m(), on: [l, r], done: done(), vars: { left: l, right: r } }); [c[l], c[r]] = [c[r], c[l]]; l++; r--; s('swap', `Swapped ${q(c[l - 1])} and ${q(c[r + 1])}. Both pointers move inwards.`, c, { marks: m(), done: done(), vars: { left: l, right: r } }); }
      s('check', 'The pointers have met or passed each other, so the loop ends.', c, { done: range(0, c.length - 1), vars: { left: l, right: r } }); s('end', `The result is ${q(c.join(''))}.`, c, { done: range(0, c.length - 1) }); return { steps, result: c.join('') }; } },
  { id: 'palindrome', fn: 'isPalindrome', name: 'Check a palindrome', pattern: 'two', ask: 'Does the text read the same backwards? Ignore spaces and capital letters.', idea: 'Compare the two ends. One mismatch is enough to stop.', cost: 'Time O(n), space O(n) for the cleaned text', input: [text('Text', 'Never odd or even')],
    java: `static boolean isPalindrome(String text) {
    String s = text.replace(" ", "").toLowerCase(); @start
    int left = 0, right = s.length() - 1; @start
    while (left < right) { @check
        if (s.charAt(left) != s.charAt(right)) @compare
            return false; @no
        left++; @move
        right--; @move
    }
    return true; @end
}`, python: `def isPalindrome(text):
    s = text.replace(" ", "").lower() @start
    left, right = 0, len(s) - 1 @start
    while left < right: @check
        if s[left] != s[right]: @compare
            return False @no
        left += 1 @move
        right -= 1 @move
    return True @end`, javascript: `function isPalindrome(text) {
  const s = text.replaceAll(' ', '').toLowerCase(); @start
  let left = 0, right = s.length - 1; @start
  while (left < right) { @check
    if (s[left] !== s[right]) @compare
      return false; @no
    left++; @move
    right--; @move
  }
  return true; @end
}`,
    run(t) { const [steps, s] = recorder(), c = [...t.replaceAll(' ', '').toLowerCase()]; let l = 0, r = c.length - 1; const o = x => ({ marks: c.length ? { left: l, right: r } : {}, done: [...range(0, l - 1), ...range(r + 1, c.length - 1)], vars: { left: l, right: r }, ...x });
      s('start', 'Remove the spaces, use small letters, and point at both ends.', c, o());
      while (l < r) { const same = c[l] === c[r]; s('compare', `Compare ${q(c[l])} with ${q(c[r])}. They are ${same ? 'the same' : 'different'}.`, c, o({ on: [l, r] })); if (!same) { s('no', 'One mismatch settles it: this is not a palindrome.', c, o({ on: [l, r] })); return { steps, result: false }; } l++; r--; s('move', 'Move both pointers inwards.', c, o()); }
      s('check', 'No letters are left to compare.', c, { done: range(0, c.length - 1) }); s('end', 'Every pair matched: this is a palindrome.', c, { done: range(0, c.length - 1) }); return { steps, result: true }; } },
  { id: 'zeros', fn: 'moveZeros', name: 'Move zeros to the end', pattern: 'two', ask: 'Move every 0 to the end and keep the other numbers in order. Don’t make a second list.', idea: 'One pointer reads every number. The other marks where the next non-zero number belongs.', cost: 'Time O(n), space O(1)', input: [nums('0, 5, 0, 3, 12')],
    java: `static int[] moveZeros(int[] nums) {
    int write = 0; @start
    for (int read = 0; read < nums.length; read++) { @read
        if (nums[read] != 0) { @read
            int keep = nums[write]; @swap
            nums[write] = nums[read]; @swap
            nums[read] = keep; @swap
            write++; @swap
        }
    }
    return nums; @end
}`, python: `def moveZeros(nums):
    write = 0 @start
    for read in range(len(nums)): @read
        if nums[read] != 0: @read
            nums[write], nums[read] = nums[read], nums[write] @swap
            write += 1 @swap
    return nums @end`, javascript: `function moveZeros(nums) {
  let write = 0; @start
  for (let read = 0; read < nums.length; read++) { @read
    if (nums[read] !== 0) { @read
      [nums[write], nums[read]] = [nums[read], nums[write]]; @swap
      write++; @swap
    }
  }
  return nums; @end
}`,
    run(n) { const [steps, s] = recorder(), a = [...n]; let w = 0; const mk = r => ({ ...(w < a.length ? { write: w } : {}), ...(r == null ? {} : { read: r }) }); s('start', 'write marks the place for the next non-zero number.', a, { marks: mk(), vars: { write: w } });
      a.forEach((_, r) => { const v = a[r]; s('read', v ? `${v} is not zero, so it belongs at place ${w}.` : 'This is a zero. Leave it and read on. write stays where it is.', a, { marks: mk(r), on: [r], done: range(0, w - 1), vars: { read: r, write: w } }); if (v) { [a[w], a[r]] = [a[r], a[w]]; w++; s('swap', w - 1 === r ? `${v} is already in the right place. write moves on.` : `Swapped ${v} into place ${w - 1}. write moves on.`, a, { marks: mk(r), done: range(0, w - 1), vars: { read: r, write: w } }); } });
      s('end', 'All numbers are read, and the zeros are at the end.', a, { done: range(0, a.length - 1) }); return { steps, result: a }; } },
  { id: 'count', fn: 'countChars', name: 'Count each character', pattern: 'count', ask: 'How many times does each character appear in a text?', idea: 'Use a map from character to number, and add one each time you see it.', cost: 'Time O(n), space O(k) for k different characters', input: [text('Text', 'success')],
    java: `static Map<Character, Integer> countChars(String text) {
    Map<Character, Integer> count = new LinkedHashMap<>(); @start
    for (char c : text.toCharArray()) { @add
        count.put(c, count.getOrDefault(c, 0) + 1); @add
    }
    return count; @end
}`, python: `def countChars(text):
    count = {} @start
    for c in text: @add
        count[c] = count.get(c, 0) + 1 @add
    return count @end`, javascript: `function countChars(text) {
  const count = new Map(); @start
  for (const c of text) { @add
    count.set(c, (count.get(c) ?? 0) + 1); @add
  }
  return count; @end
}`,
    run(t) { const [steps, s] = recorder(), c = [...t], m = new Map(); s('start', 'Start with an empty map.', c, { vars: { count: show(m) } }); c.forEach((x, i) => { m.set(x, (m.get(x) ?? 0) + 1); s('add', m.get(x) === 1 ? `${q(x)} is new, so its count becomes 1.` : `${q(x)} was here before. Its count goes up to ${m.get(x)}.`, c, { marks: { c: i }, on: [i], done: range(0, i - 1), vars: { count: show(m) } }); }); s('end', 'Every character is counted.', c, { done: range(0, c.length - 1), vars: { count: show(m) } }); return { steps, result: m }; } },
  { id: 'unique', fn: 'firstUnique', name: 'First character that doesn’t repeat', pattern: 'count', ask: 'Find the first character that appears only once.', idea: 'Count everything first. Then read the text again, in order, and stop at the first count of 1.', cost: 'Time O(n), space O(k) for k different characters', input: [text('Text', 'swiss')],
    java: `static Character firstUnique(String text) {
    Map<Character, Integer> count = new HashMap<>(); @count
    for (char c : text.toCharArray()) @count
        count.put(c, count.getOrDefault(c, 0) + 1); @count
    for (char c : text.toCharArray()) @look
        if (count.get(c) == 1) return c; @look @found
    return null; @none
}`, python: `def firstUnique(text):
    count = {} @count
    for c in text: @count
        count[c] = count.get(c, 0) + 1 @count
    for c in text: @look
        if count[c] == 1: @look
            return c @found
    return None @none`, javascript: `function firstUnique(text) {
  const count = new Map(); @count
  for (const c of text) @count
    count.set(c, (count.get(c) ?? 0) + 1); @count
  for (const c of text) @look
    if (count.get(c) === 1) return c; @look @found
  return null; @none
}`,
    run(t) { const [steps, s] = recorder(), c = [...t], m = new Map(); c.forEach((x, i) => { m.set(x, (m.get(x) ?? 0) + 1); s('count', `First pass: count ${q(x)}.`, c, { marks: { c: i }, on: [i], vars: { count: show(m) } }); });
      for (let i = 0; i < c.length; i++) { const n = m.get(c[i]); s('look', `Second pass: ${q(c[i])} appears ${n === 1 ? 'once' : n + ' times, so skip it'}.`, c, { marks: { c: i }, on: [i], done: range(0, i - 1), vars: { count: show(m) } }); if (n === 1) { s('found', `The answer is ${q(c[i])}. Stop here, because later ones don’t matter.`, c, { on: [i] }); return { steps, result: c[i] }; } } s('none', 'Every character repeats, so there is no answer.', c); return { steps, result: null }; } },
  { id: 'anagram', fn: 'isAnagram', name: 'Check an anagram', pattern: 'count', ask: 'Do two words use exactly the same letters, such as “listen” and “silent”?', idea: 'Count the letters of the first word up. Then count down with the second. Nothing may go missing.', cost: 'Time O(n), space O(k) for k different letters', input: [text('First word', 'listen'), text('Second word', 'silent')],
    java: `static boolean isAnagram(String a, String b) {
    if (a.length() != b.length()) return false; @length
    Map<Character, Integer> count = new HashMap<>(); @up
    for (char c : a.toCharArray()) @up
        count.put(c, count.getOrDefault(c, 0) + 1); @up
    for (char c : b.toCharArray()) { @down
        if (count.getOrDefault(c, 0) == 0) return false; @down @no
        count.put(c, count.get(c) - 1); @down
    }
    return true; @end
}`, python: `def isAnagram(a, b):
    if len(a) != len(b): @length
        return False @length
    count = {} @up
    for c in a: @up
        count[c] = count.get(c, 0) + 1 @up
    for c in b: @down
        if count.get(c, 0) == 0: @down
            return False @no
        count[c] -= 1 @down
    return True @end`, javascript: `function isAnagram(a, b) {
  if (a.length !== b.length) return false; @length
  const count = new Map(); @up
  for (const c of a) @up
    count.set(c, (count.get(c) ?? 0) + 1); @up
  for (const c of b) { @down
    if (!count.get(c)) return false; @down @no
    count.set(c, count.get(c) - 1); @down
  }
  return true; @end
}`,
    run(x, y) { const [steps, s] = recorder(), a = [...x], b = [...y], m = new Map(); s('length', a.length === b.length ? `Both words have ${a.length} letters, so they could match.` : `The lengths are ${a.length} and ${b.length}. They can’t match.`, a); if (a.length !== b.length) return { steps, result: false };
      a.forEach((c, i) => { m.set(c, (m.get(c) ?? 0) + 1); s('up', `First word: add ${q(c)}.`, a, { marks: { c: i }, on: [i], done: range(0, i - 1), vars: { count: show(m) } }); });
      for (let i = 0; i < b.length; i++) { const c = b[i]; if (!m.get(c)) { s('no', `Second word: no ${q(c)} is left in the map, so this is not an anagram.`, b, { marks: { c: i }, on: [i], done: range(0, i - 1), vars: { count: show(m) } }); return { steps, result: false }; } m.set(c, m.get(c) - 1); s('down', `Second word: use up one ${q(c)}.`, b, { marks: { c: i }, on: [i], done: range(0, i - 1), vars: { count: show(m) } }); }
      s('end', 'Every count is back to 0. The words are anagrams.', b, { done: range(0, b.length - 1), vars: { count: show(m) } }); return { steps, result: true }; } },
  { id: 'duplicates', fn: 'findDuplicates', name: 'Find the duplicates', pattern: 'seen', ask: 'Which numbers appear more than once? List each of them once.', idea: 'Keep a set of what you have seen. If a number is already there, it is a duplicate.', cost: 'Time O(n), space O(n)', input: [nums('4, 7, 4, 9, 7, 1')],
    java: `static Set<Integer> findDuplicates(int[] nums) {
    Set<Integer> seen = new HashSet<>(); @start
    Set<Integer> twice = new LinkedHashSet<>(); @start
    for (int n : nums) { @look
        if (!seen.add(n)) @look
            twice.add(n); @twice
    }
    return twice; @end
}`, python: `def findDuplicates(nums):
    seen = set() @start
    twice = [] @start
    for n in nums: @look
        if n in seen and n not in twice: @look
            twice.append(n) @twice
        seen.add(n) @look
    return twice @end`, javascript: `function findDuplicates(nums) {
  const seen = new Set(); @start
  const twice = new Set(); @start
  for (const n of nums) { @look
    if (seen.has(n)) twice.add(n); @look @twice
    seen.add(n); @look
  }
  return [...twice]; @end
}`,
    run(a) { const [steps, s] = recorder(), seen = new Set(), two = new Set(), v = () => ({ seen: [...seen].join(', ') || 'empty', twice: [...two].join(', ') || 'empty' }); s('start', 'Start with two empty sets.', a, { vars: v() });
      a.forEach((n, i) => { const old = seen.has(n); if (old) two.add(n); seen.add(n); s(old ? 'twice' : 'look', old ? `${n} is already in seen, so it is a duplicate.` : `${n} is new. Remember it.`, a, { marks: { n: i }, on: [i], done: range(0, i - 1), vars: v() }); }); s('end', two.size ? `The duplicates are ${[...two].join(', ')}.` : 'There are no duplicates.', a, { done: range(0, a.length - 1), vars: v() }); return { steps, result: [...two] }; } },
  { id: 'twosum', fn: 'twoSum', name: 'Two numbers that add up', pattern: 'seen', ask: 'Find the positions of two numbers whose sum is the target.', idea: 'For each number, work out the partner it needs, and check whether you have already passed it.', cost: 'Time O(n), space O(n). Checking every pair would be O(n²).', input: [nums('3, 8, 5, 11, 2'), { label: 'Target', value: '13', type: 'number' }],
    java: `static int[] twoSum(int[] nums, int target) {
    Map<Integer, Integer> place = new HashMap<>(); @start
    for (int i = 0; i < nums.length; i++) { @look
        int need = target - nums[i]; @look
        if (place.containsKey(need)) @look
            return new int[] { place.get(need), i }; @found
        place.put(nums[i], i); @keep
    }
    return new int[0]; @none
}`, python: `def twoSum(nums, target):
    place = {} @start
    for i, n in enumerate(nums): @look
        need = target - n @look
        if need in place: @look
            return [place[need], i] @found
        place[n] = i @keep
    return [] @none`, javascript: `function twoSum(nums, target) {
  const place = new Map(); @start
  for (let i = 0; i < nums.length; i++) { @look
    const need = target - nums[i]; @look
    if (place.has(need)) @look
      return [place.get(need), i]; @found
    place.set(nums[i], i); @keep
  }
  return []; @none
}`,
    run(a, t) { const [steps, s] = recorder(), m = new Map(); s('start', 'place will hold each number and its position.', a, { vars: { target: t, place: show(m) } });
      for (let i = 0; i < a.length; i++) { const need = t - a[i], v = () => ({ target: t, need, place: show(m) }); s('look', `${a[i]} needs ${need} to reach ${t}. ${m.has(need) ? `${need} was at position ${m.get(need)}.` : 'It hasn’t appeared yet.'}`, a, { marks: { i }, on: [i], vars: v() }); if (m.has(need)) { const r = [m.get(need), i]; s('found', `Found them: positions ${r[0]} and ${r[1]}.`, a, { on: r, vars: v() }); return { steps, result: r }; } m.set(a[i], i); s('keep', `Remember that ${a[i]} is at position ${i}.`, a, { marks: { i }, vars: v() }); }
      s('none', 'No two numbers add up to the target.', a); return { steps, result: [] }; } },
  { id: 'second', fn: 'secondLargest', name: 'Second largest number', pattern: 'pass', ask: 'Find the second largest different number without sorting.', idea: 'Keep the best two so far. When a new largest arrives, the old one becomes second.', cost: 'Time O(n), space O(1)', input: [nums('12, 35, 1, 35, 10, 34')],
    java: `static Integer secondLargest(int[] nums) {
    Integer largest = null, second = null; @start
    for (int n : nums) {
        if (largest == null || n > largest) { @top
            second = largest; @top
            largest = n; @top
        } else if (n < largest && (second == null || n > second)) { @next
            second = n; @next
        } @skip
    }
    return second; @end
}`, python: `def secondLargest(nums):
    largest = second = None @start
    for n in nums: @skip
        if largest is None or n > largest: @top
            second = largest @top
            largest = n @top
        elif n < largest and (second is None or n > second): @next
            second = n @next
    return second @end`, javascript: `function secondLargest(nums) {
  let largest = null, second = null; @start
  for (const n of nums) {
    if (largest === null || n > largest) { @top
      second = largest; @top
      largest = n; @top
    } else if (n < largest && (second === null || n > second)) { @next
      second = n; @next
    } @skip
  }
  return second; @end
}`,
    run(a) { const [steps, s] = recorder(); let l = null, z = null; const v = () => ({ largest: l ?? 'none', second: z ?? 'none' }); s('start', 'Nothing is known yet.', a, { vars: v() });
      a.forEach((n, i) => { let tag, note; if (l === null || n > l) { note = l === null ? `${n} is the first number, so it is the largest so far.` : `${n} beats ${l}. The old largest becomes second.`; z = l; l = n; tag = 'top'; } else if (n < l && (z === null || n > z)) { note = `${n} is below ${l} but ${z === null ? 'is the best second so far' : 'beats ' + z}.`; z = n; tag = 'next'; } else { tag = 'skip'; note = n === l ? `${n} equals the largest. We want a different number, so skip it.` : `${n} changes nothing.`; } s(tag, note, a, { marks: { n: i }, on: [i], done: range(0, i - 1), vars: v() }); });
      s('end', z === null ? 'There is no second different number.' : `The answer is ${z}.`, a, { vars: v() }); return { steps, result: z }; } },
  { id: 'missing', fn: 'missingNumber', name: 'Find the missing number', pattern: 'pass', ask: 'A list holds the numbers 1 to n, but one is missing. Which one?', idea: 'You know what the full sum should be: n × (n + 1) ÷ 2. Take away what is there, and the missing number is left.', cost: 'Time O(n), space O(1)', input: [nums('3, 1, 5, 2')],
    check: a => new Set(a).size === a.length && a.every(n => n >= 1 && n <= a.length + 1) ? '' : 'Use the numbers from 1 upwards, each one once, with one of them left out. For example: 3, 1, 5, 2.',
    java: `static int missingNumber(int[] nums) {
    int n = nums.length + 1; @start
    int left = n * (n + 1) / 2; @start
    for (int x : nums) @take
        left -= x; @take
    return left; @end
}`, python: `def missingNumber(nums):
    n = len(nums) + 1 @start
    left = n * (n + 1) // 2 @start
    for x in nums: @take
        left -= x @take
    return left @end`, javascript: `function missingNumber(nums) {
  const n = nums.length + 1; @start
  let left = n * (n + 1) / 2; @start
  for (const x of nums) @take
    left -= x; @take
  return left; @end
}`,
    run(a) { const [steps, s] = recorder(), n = a.length + 1; let left = n * (n + 1) / 2; s('start', `The full list has ${n} numbers, and their sum is ${left}.`, a, { vars: { n, left } }); a.forEach((x, i) => { left -= x; s('take', `Take away ${x}. ${left} is left.`, a, { marks: { x: i }, on: [i], done: range(0, i - 1), vars: { n, left } }); }); s('end', `What is left is the missing number: ${left}.`, a, { done: range(0, a.length - 1), vars: { left } }); return { steps, result: left }; } },
  { id: 'brackets', fn: 'isBalanced', name: 'Balanced brackets', pattern: 'stack', ask: 'Does every bracket close in the right order? Think of checking JSON or a formula.', idea: 'Put each opening bracket on a stack. A closing bracket must match the one on top.', cost: 'Time O(n), space O(n)', input: [text('Text', '{[()]}(]')],
    java: `static boolean isBalanced(String text) {
    Map<Character, Character> pair = Map.of(')', '(', ']', '[', '}', '{'); @start
    Deque<Character> stack = new ArrayDeque<>(); @start
    for (char c : text.toCharArray()) { @skip
        if (pair.containsValue(c)) { @push
            stack.push(c); @push
        } else if (pair.containsKey(c)) { @pop
            if (stack.isEmpty() || stack.pop() != pair.get(c)) @pop
                return false; @no
        }
    }
    return stack.isEmpty(); @end
}`, python: `def isBalanced(text):
    pair = {")": "(", "]": "[", "}": "{"} @start
    stack = [] @start
    for c in text: @skip
        if c in "([{": @push
            stack.append(c) @push
        elif c in pair: @pop
            if not stack or stack.pop() != pair[c]: @pop
                return False @no
    return not stack @end`, javascript: `function isBalanced(text) {
  const pair = { ')': '(', ']': '[', '}': '{' }; @start
  const stack = []; @start
  for (const c of text) { @skip
    if ('([{'.includes(c)) { @push
      stack.push(c); @push
    } else if (pair[c]) { @pop
      if (stack.pop() !== pair[c]) @pop
        return false; @no
    }
  }
  return stack.length === 0; @end
}`,
    run(t) { const [steps, s] = recorder(), c = [...t], pair = { ')': '(', ']': '[', '}': '{' }, st = [], v = () => ({ 'stack, top last': st.join(' ') || 'empty' }); s('start', 'Start with an empty stack.', c, { vars: v() });
      for (let i = 0; i < c.length; i++) { const x = c[i], o = () => ({ marks: { c: i }, on: [i], done: range(0, i - 1), vars: v() }); if ('([{'.includes(x)) { st.push(x); s('push', `${x} opens, so put it on the stack.`, c, o()); } else if (Object.hasOwn(pair, x)) { const top = st.pop(); if (top !== pair[x]) { s('no', top ? `${x} closes, but the last one opened was ${top}. Not balanced.` : `${x} closes, but nothing is open. Not balanced.`, c, o()); return { steps, result: false }; } s('pop', `${x} matches ${top} on top. Take it off.`, c, o()); } else s('skip', `${q(x)} is not a bracket. Skip it.`, c, o()); }
      s('end', st.length ? `${st.join(' ')} was never closed. Not balanced.` : 'The stack is empty, so every bracket was closed. Balanced.', c, { vars: v() }); return { steps, result: !st.length }; } },
  { id: 'longest', fn: 'longestUnique', name: 'Longest part without a repeat', pattern: 'window', ask: 'How long is the longest stretch of a text in which no character repeats?', idea: 'Grow a window to the right. When a character repeats inside it, move the start just past the earlier one.', cost: 'Time O(n), space O(k) for k different characters', input: [text('Text', 'abcabdeb')],
    java: `static int longestUnique(String text) {
    Map<Character, Integer> last = new HashMap<>(); @start
    int start = 0, best = 0; @start
    for (int end = 0; end < text.length(); end++) { @grow
        char c = text.charAt(end); @grow
        if (last.getOrDefault(c, -1) >= start) @shrink
            start = last.get(c) + 1; @shrink
        last.put(c, end); @grow
        best = Math.max(best, end - start + 1); @grow
    }
    return best; @end
}`, python: `def longestUnique(text):
    last = {} @start
    start = best = 0 @start
    for end, c in enumerate(text): @grow
        if last.get(c, -1) >= start: @shrink
            start = last[c] + 1 @shrink
        last[c] = end @grow
        best = max(best, end - start + 1) @grow
    return best @end`, javascript: `function longestUnique(text) {
  const last = new Map(); @start
  let start = 0, best = 0; @start
  for (let end = 0; end < text.length; end++) { @grow
    const c = text[end]; @grow
    if ((last.get(c) ?? -1) >= start) @shrink
      start = last.get(c) + 1; @shrink
    last.set(c, end); @grow
    best = Math.max(best, end - start + 1); @grow
  }
  return best; @end
}`,
    run(t) { const [steps, s] = recorder(), c = [...t], last = new Map(); let a = 0, best = 0; s('start', 'The window is empty.', c, { vars: { start: 0, best: 0 } });
      c.forEach((x, e) => { if ((last.get(x) ?? -1) >= a) { const old = last.get(x); a = old + 1; s('shrink', `${q(x)} is already in the window, at position ${old}. Move start to ${a}.`, c, { marks: { start: a, end: e }, on: range(a, e), vars: { start: a, end: e, best } }); } last.set(x, e); const n = e - a + 1, up = n > best; best = Math.max(best, n); s('grow', `The window is ${q(c.slice(a, e + 1).join(''))}, length ${n}.${up ? ' That is a new best.' : ''}`, c, { marks: { start: a, end: e }, on: range(a, e), vars: { start: a, end: e, best } }); });
      s('end', `The longest stretch has ${best} ${best === 1 ? 'character' : 'characters'}.`, c, { vars: { best } }); return { steps, result: best }; } },
];
export const LANG = { java: 'Java', python: 'Python', javascript: 'JavaScript' };
export const lines = (p, lang) => p[lang].split('\n').map(l => { const [code, ...tags] = l.split(/ @(?=[a-z]+(?: @|$))/); return { code, tags }; });
export function parse(p, values) {
  const out = []; for (const [i, f] of p.input.entries()) { const v = values[i];
    if (f.type === 'text') { if ([...v].length > 24) throw new Error('Use up to 24 characters, so that every step fits on the screen.'); if (!v.trim()) throw new Error(`${f.label} is empty.`); out.push(v); }
    else { const a = v.split(/[\s,]+/).filter(Boolean); if (!a.length || a.some(x => !/^-?\d{1,6}$/.test(x))) throw new Error(f.type === 'number' ? 'Target must be one whole number.' : 'Use whole numbers separated by commas, such as 4, 7, 4.'); if (f.type === 'number') { if (a.length > 1) throw new Error('Target must be one whole number.'); out.push(+a[0]); } else { if (a.length > 14) throw new Error('Use up to 14 numbers, so that every step fits on the screen.'); out.push(a.map(Number)); } } }
  const bad = p.check?.(...out); if (bad) throw new Error(bad); return out;
}
