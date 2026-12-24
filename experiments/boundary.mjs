// Which test values catch which range mistakes? Rule: ages 18 to 60 are allowed, whole numbers only.
import { pathToFileURL } from 'node:url';
export const right = n => n >= 18 && n <= 60;
export const BUGS = [
  ['n > 18 instead of n >= 18', n => n > 18 && n <= 60],
  ['n < 60 instead of n <= 60', n => n >= 18 && n < 60],
  ['n >= 17 instead of n >= 18', n => n >= 17 && n <= 60],
  ['n <= 61 instead of n <= 60', n => n >= 18 && n <= 61],
  ['the upper limit is missing', n => n >= 18],
  ['the lower limit is missing', n => n <= 60],
  ['|| instead of &&', n => n >= 18 || n <= 60],
  ['== 18 instead of >= 18', n => n == 18 && n <= 60],
];
export const SETS = { 'One normal age': [35], 'Three normal ages': [25, 35, 45], 'Normal, far below, far above': [35, 5, 90], 'The limits only': [18, 60], 'Just outside only': [17, 61], 'Four edges': [17, 18, 60, 61], 'Four edges and a middle': [17, 18, 35, 60, 61] };
export const caught = v => BUGS.filter(([, f]) => v.some(n => f(n) !== right(n))).map(b => b[0]);
if (import.meta.url === pathToFileURL(process.argv[1]).href) for (const [k, v] of Object.entries(SETS)) { const c = caught(v); console.log(`${k} (${v}): ${c.length} of ${BUGS.length}. Missed: ${BUGS.map(b => b[0]).filter(b => !c.includes(b)).join('; ') || 'none'}`); }
