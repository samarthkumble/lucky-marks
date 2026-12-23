/**
 * A second program that shares no code with the engine. The same questions and wrong methods are written again as plain
 * JavaScript, and the smallest one-number change is found by trying everything. If the engine and this file disagree on
 * even one question, the run fails.  Usage: npm run prove [how many random questions]
 */
import { READY } from '../src/engine/library.js';
import { check, distance, original, repair, type Question } from '../src/engine/check.js';
import { Rat } from '../src/engine/rational.js';

type F = (...x: number[]) => number | string | null;
const hcf = (a: number, b: number): number => (b ? hcf(b, a % b) : Math.abs(a));
const big = (x: number, y: number) => (Math.abs(x - y) < 1e-9 ? 'equal' : x > y ? 'left' : 'right');
const cross: F = (a, b) => {
  for (const c of String(a)) if (String(b).includes(c)) { const x = String(a!).replace(c, ''), y = String(b!).replace(c, ''); if (x && y && +y) return +x / +y; }
  return null;
};
const whole = (x: number) => Number.isInteger(+x.toFixed(9));
interface Plain { ok: (...x: number[]) => boolean; right: F; wrong: Record<string, F> }
export const PLAIN: Record<string, Plain> = {
  hcf: { ok: (a, b) => a! < b! && hcf(a!, b!) > 1, right: (a, b) => hcf(a!, b!), wrong: { subtract: (a, b) => b! - a!, smaller: (a, b) => Math.min(a!, b!), lcm: (a, b) => a! * b! / hcf(a!, b!), divide: (a, b) => Math.floor(b! / a!), two: (a, b) => (a! % 2 === 0 && b! % 2 === 0 ? 2 : 1) } },
  cancel: { ok: (a, b) => a! < b! && hcf(a!, b!) > 1 && a! % 10 > 0 && b! % 10 > 0, right: (a, b) => a! / b!, wrong: { cross, halve: (a, b) => a! / 2 / b!, takeaway: (a, b) => (a! - 1) / (b! - 1) } },
  area: { ok: (a, b) => a! <= b!, right: (a, b) => a! * b!, wrong: { perimeter: (a, b) => 2 * a! + 2 * b!, add: (a, b) => a! + b!, square: (_a, b) => b! * b!, half: (a, b) => a! * b! / 2 } },
  square: { ok: () => true, right: (a) => a! * a! + a!, wrong: { double: (a) => 3 * a!, cube: (a) => a! ** 3, four: (a) => a! + 2 } },
  gap: { ok: (b, c, d) => c! < d! && b !== d && (c! * b!) % d! === 0, right: (b, c, d) => c! * b! / d!, wrong: { across: (_b, c, d) => d! - c!, samegap: (b, c, d) => c! + b! - d!, copy: (_b, c) => c!, bottoms: (b, _c, d) => Math.abs(d! - b!) } },
  average: { ok: (a, b, c) => a! < b! && b! < c! && (a! + b! + c!) % 3 === 0, right: (a, b, c) => (a! + b! + c!) / 3, wrong: { middle: (_a, b) => b!, ends: (a, _b, c) => (a! + c!) / 2, total: (a, b, c) => a! + b! + c!, two: (a, b, c) => (a! + b! + c!) / 2 } },
  percent: { ok: () => true, right: (a, b) => a! * b! / 100, wrong: { divide: (a, b) => b! / a!, take: (a, b) => b! - a!, ten: (_a, b) => b! / 10, half: (_a, b) => b! / 2 } },
  negative: { ok: (a, b) => a !== b, right: (a, b) => a! - b!, wrong: { minus: (a, b) => -Math.abs(Math.abs(a!) - Math.abs(b!)), ignore: (a, b) => Math.abs(Math.abs(a!) - Math.abs(b!)), addboth: (a, b) => a! + b! } },
  fractions: { ok: (a, b, c, d) => a! < b! && c! < d! && a! * d! !== c! * b! && b !== d, right: (a, b, c, d) => big(a! / b!, c! / d!), wrong: { top: (a, _b, c) => big(a!, c!), bottom: (_a, b, _c, d) => big(d!, b!), gap: (a, b, c, d) => big(d! - c!, b! - a!), digits: (a, b, c, d) => big(a! + b!, c! + d!) } },
  decimals: { ok: (a, b) => a !== b, right: (a, b) => big(a!, b!), wrong: (() => { const tail = (x: number) => +(String(x).split('.')[1] ?? 0), places = (x: number) => (String(x).split('.')[1] ?? '').length; return { whole: (a, b) => big(tail(a!), tail(b!)), longer: (a, b) => big(places(a!), places(b!)), shorter: (a, b) => big(places(b!), places(a!)) }; })() },
};
const same = (x: number | string | null, y: number | string | null) => x !== null && y !== null && (typeof x === 'number' && typeof y === 'number' ? Math.abs(x - y) < 1e-9 : x === y);
const simple = (x: number | string, wasWhole: boolean) => typeof x === 'string' || ((!wasWhole || whole(x)) && !(whole(x) && (Math.round(x) === 0 || Math.round(x) === 1)));
const bottom = (x: number) => { for (let d = 1; d <= 12; d++) if (whole(x * d)) return true; return false; };

/** The nearest one-number change that catches everything, by brute force; null if there is none. */
export function nearest(q: Question, p: Plain): number | null {
  const start = q.slots.map((s) => +s.value), was = p.right(...start)!, wasWhole = typeof was === 'number' && whole(was);
  let best: number | null = null;
  q.slots.forEach((s, i) => {
    for (let v = +s.min; v <= +s.max + 1e-9; v += +s.step) {
      const x = [...start]; x[i] = +v.toFixed(4);
      if (x[i] === start[i] || !p.ok(...x)) continue;
      const r = p.right(...x)!;
      if (!simple(r, wasWhole) || (typeof r === 'number' && !bottom(r))) continue;
      const w = Object.values(p.wrong).map((f) => f(...x));
      if (w.some((y) => y === null || same(y, r))) continue;
      const far = Math.abs(x[i]! - start[i]!) / (Math.abs(start[i]!) || 1);
      if (best === null || far < best - 1e-12) best = far;
    }
  });
  return best;
}
/** Small repeatable random numbers. */
export function dice(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function compare(count: number, seed = 1) {
  const roll = dice(seed), out = { questions: 0, answers: 0, repairs: 0, noSmallFix: 0, wrong: [] as string[] };
  while (out.questions < count) {
    const { id, question } = READY[Math.floor(roll() * READY.length)]!, p = PLAIN[id]!;
    const x = question.slots.map((s) => { const steps = Math.round((+s.max - +s.min) / +s.step); return +(+s.min + Math.floor(roll() * (steps + 1)) * +s.step).toFixed(4); });
    if (!p.ok(...x)) continue;
    const q = { ...question, slots: question.slots.map((s, i) => ({ ...s, value: String(x[i]) })) };
    out.questions++;
    const r = check(q, original(q)), truth = p.right(...x)!;
    for (const o of r.outcomes) {
      const theirs = p.wrong[o.method.id]!(...x), ours = o.answer instanceof Rat ? o.answer.toNumber() : o.answer;
      out.answers++;
      if (!(ours === null && theirs === null) && !same(ours, theirs)) out.wrong.push(`${id} ${x} ${o.method.id}: ${ours} and ${theirs}`);
      if (o.lucky !== same(theirs, truth)) out.wrong.push(`${id} ${x} ${o.method.id}: marks differ`);
    }
    if (r.lucky && !['fractions', 'decimals', 'negative'].includes(id)) {
      const f = repair(q)!, b = nearest(q, p);
      out.repairs++;
      if (b === null) out.noSmallFix++;
      const oneChange = f.report.lucky === 0 && f.changed === 1;
      if ((b !== null) !== oneChange && !(b === null && f.changed !== 1)) out.wrong.push(`${id} ${x}: engine changed ${f.changed}, second program found ${b}`);
      if (b !== null && oneChange && Math.abs(distance(q, f.numbers) - b) > 1e-9) out.wrong.push(`${id} ${x}: nearest is ${b}, engine gave ${distance(q, f.numbers)}`);
    }
  }
  return out;
}
if (process.argv[1]?.endsWith('second-opinion.ts')) {
  const n = +(process.argv[2] ?? 10_000), t = Date.now(), r = compare(n);
  console.log(`${r.questions} random questions, ${r.answers} answers compared, ${r.repairs} repairs compared (${r.noSmallFix} needed more than one number), ${r.wrong.length} disagreements, ${((Date.now() - t) / 1000).toFixed(1)} s`);
  r.wrong.slice(0, 20).forEach((w) => console.log('  ', w));
  if (r.wrong.length) process.exit(1);
}
