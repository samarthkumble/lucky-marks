/** Which wrong methods get full marks on a question, and which numbers would catch them. */
import { Rat } from './rational.js';
import { parse, sameValue, tryRun, type Env, type Value } from './lang.js';

export interface Slot { name: string; value: string; min: string; max: string; step: string }
export interface Method {
  id: string;
  /** What the child does, in a few words: "Subtracts the numbers". */
  name: string;
  /** The child's working, with slots in braces: "{b} - {a}". */
  working: string;
  code: string;
  source: 'library' | 'ai' | 'code';
}
export interface Question {
  /** The question with slots in braces: "What is the highest common factor of {a} and {b}?" */
  text: string;
  topic: string;
  slots: Slot[];
  /** The right method. */
  right: string;
  /** Rules the numbers must keep, for example "a < b". */
  rules: string[];
  methods: Method[];
}
export type Numbers = Record<string, string>;
export interface Outcome { method: Method; answer: Value | null; lucky: boolean }
export interface Report { answer: Value; outcomes: Outcome[]; lucky: number }

export const envOf = (n: Numbers): Env => Object.fromEntries(Object.entries(n).map(([k, v]) => [k, Rat.of(v)]));
export const original = (q: Question): Numbers => Object.fromEntries(q.slots.map((s) => [s.name, s.value]));
export const fill = (t: string, n: Numbers) => t.replace(/\{(\w+)\}/g, (m, k: string) => n[k] ?? m);

export function keepsRules(q: Question, env: Env): boolean {
  return q.rules.every((r) => { const v = tryRun(r, env); return v instanceof Rat && v.n !== 0n; });
}

export function check(q: Question, n: Numbers): Report {
  const env = envOf(n);
  const answer = tryRun(q.right, env);
  if (answer === null) throw new Error('The right method does not work on these numbers.');
  const outcomes = q.methods.map((method) => {
    const a = tryRun(method.code, env);
    return { method, answer: a, lucky: a !== null && sameValue(a, answer) };
  });
  return { answer, outcomes, lucky: outcomes.filter((o) => o.lucky).length };
}

/** Every value a slot may take, nearest to the original first. */
export function choices(s: Slot, limit = 60): string[] {
  const min = Rat.of(s.min), max = Rat.of(s.max), step = Rat.of(s.step), v0 = Rat.of(s.value).toNumber();
  if (step.n <= 0n || max.cmp(min) < 0) throw new Error(`bad range for ${s.name}`);
  const places = Math.max(...[s.min, s.max, s.step, s.value].map((x) => (x.split('.')[1] ?? '').length));
  const all: string[] = [];
  for (let v = min, i = 0; v.cmp(max) <= 0 && i < 2000; v = v.add(step), i++) all.push(trim(v.toNumber().toFixed(places)));
  return all.sort((a, b) => Math.abs(+a - v0) - Math.abs(+b - v0)).slice(0, limit);
}
const trim = (s: string) => (s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s);

function* combos(q: Question, cap: number): Generator<Numbers> {
  const lists = q.slots.map((s) => choices(s, q.slots.length <= 2 ? 60 : q.slots.length === 3 ? 24 : 11));
  const idx = lists.map(() => 0);
  let made = 0;
  while (made++ < cap) {
    yield Object.fromEntries(q.slots.map((s, i) => [s.name, lists[i]![idx[i]!]!]));
    let k = 0;
    while (k < idx.length && ++idx[k]! >= lists[k]!.length) idx[k++] = 0;
    if (k === idx.length) return;
  }
}

/** Does another way of writing the right method agree with ours on up to 600 versions of the question? */
export function sameMethod(q: Question, code: string): { same: boolean; versions: number } {
  let seen = 0;
  const lists = q.slots.map((s) => { const all = choices(s, 2000), k = Math.max(1, Math.floor(all.length / 12)); return [s.value, ...all.filter((_, i) => i % k === 0)].slice(0, 13); });
  const idx = lists.map(() => 0);
  while (seen < 600) {
    const env = envOf(Object.fromEntries(q.slots.map((s, i) => [s.name, lists[i]![idx[i]!]!])));
    if (keepsRules(q, env)) {
      seen++;
      const a = tryRun(q.right, env), b = tryRun(code, env);
      if ((a === null) !== (b === null) || (a !== null && !sameValue(a, b!))) return { same: false, versions: seen };
    }
    let k = 0;
    while (k < idx.length && ++idx[k]! >= lists[k]!.length) idx[k++] = 0;
    if (k === idx.length) break;
  }
  return { same: seen > 0, versions: seen };
}

const SIGN = { '+': '+', '-': '-', '*': '×', '/': '÷' } as const;
/**
 * Every sum a child could do in one step with the numbers in front of them, and every number they could just copy.
 * The AI suggests likely mistakes; this makes sure no one-step shortcut is missed.
 */
export function simpleSums(q: Question): Method[] {
  const names = q.slots.map((s) => s.name), out: Method[] = [];
  const add = (code: string, working: string, name: string) => out.push({ id: `sum${out.length}`, name, working, code, source: 'code' });
  const op = (x: string, o: keyof typeof SIGN, y: string) => ({ code: `${x} ${o} ${y}`, show: `{${x}} ${SIGN[o]} {${y}}` });
  for (const a of names) add(a, `{${a}}`, 'Copies a number from the question');
  names.forEach((a, i) => names.forEach((b, j) => {
    for (const o of ['+', '-', '*', '/'] as const) {
      if (i === j || (i > j && (o === '+' || o === '*'))) continue;
      const s = op(a, o, b);
      add(s.code, s.show, { '+': 'Just adds two of the numbers', '-': 'Just subtracts two of the numbers', '*': 'Just multiplies two of the numbers', '/': 'Just divides two of the numbers' }[o]);
    }
  }));
  // Minus signs have shortcuts of their own: drop them, or drop them and always put one back at the end.
  const below = new Set(q.slots.filter((s) => +s.value < 0).map((s) => s.name));
  names.forEach((a, i) => names.slice(i + 1).forEach((b) => {
    if (!below.has(a) && !below.has(b)) return;
    const x = `abs(${a})`, y = `abs(${b})`;
    for (const [code, show, doing] of [
      [`max(${x}, ${y}) - min(${x}, ${y})`, `{big:${a},${b}} - {small:${a},${b}}`, 'takes the small one from the big one'],
      [`${x} + ${y}`, `{size:${a}} + {size:${b}}`, 'adds'],
      [`${x} * ${y}`, `{size:${a}} × {size:${b}}`, 'multiplies'],
    ] as const) {
      add(code, show, `Forgets the minus signs and ${doing}`);
      add(`-(${code})`, `${show}, then a minus`, `Forgets the minus signs, ${doing}, always writes a minus in front`);
    }
  }));
  return out;
}

export interface Rejected { method: Method; reason: string }
/** Keeps a method only if it runs, works on this question and really differs from the right one. */
export function screen(q: Question, versions = 4000): { kept: Method[]; rejected: Rejected[] } {
  const envs: Env[] = [];
  for (const n of combos(q, versions)) { const e = envOf(n); if (keepsRules(q, e) && tryRun(q.right, e) !== null) envs.push(e); }
  const home = envOf(original(q));
  const seen = new Map<string, string>();
  const kept: Method[] = [], rejected: Rejected[] = [];
  for (const m of q.methods) {
    const no = (reason: string) => rejected.push({ method: m, reason });
    try { parse(m.code); } catch (e) { no(`cannot be read: ${(e as Error).message}`); continue; }
    if (tryRun(m.code, home) === null) { no('gets stuck on this question'); continue; }
    if (m.source !== 'code' && !q.slots.some((s) => new RegExp(`\\b${s.name}\\b`).test(m.code))) { no('ignores the numbers in the question'); continue; }
    const print = envs.map((e) => { const v = tryRun(m.code, e); return v === null ? '?' : String(v); });
    if (print.every((v, i) => v === String(tryRun(q.right, envs[i]!)))) { no('is the right method under another name'); continue; }
    const key = print.join('|');
    const twin = seen.get(key);
    if (twin) { no(`does the same as "${twin}"`); continue; }
    seen.set(key, m.name);
    kept.push(m);
  }
  return { kept, rejected };
}

/** What the teacher wants to keep while the numbers change. */
export interface Keep {
  /** These numbers must not move. */
  hold?: string[];
  /** The right answer must stay the same. */
  answer?: boolean;
  /** A two-digit number stays a two-digit number. */
  digits?: boolean;
}
export interface Fix {
  numbers: Numbers;
  report: Report;
  changed: number;
  /** Every wrong method gives a different wrong answer, so the answer alone names the mistake. */
  tellsApart: boolean;
  /** How many versions of the question were tried. */
  tried: number;
  /** True when every smaller change was tried and none of them works, so this one is proved to be the smallest. */
  proved: boolean;
}

const digitsOf = (v: string) => v.replace(/[-.]/g, '').replace(/^0+/, '').length;
/** How far a set of numbers is from the original, each number measured against its own size. */
export const distance = (q: Question, n: Numbers) => q.slots.reduce((t, s) => t + Math.abs(+n[s.name]! - +s.value) / (Math.abs(+s.value) || 1), 0);

function* pick<T>(xs: T[], k: number, from = 0): Generator<T[]> {
  if (k === 0) { yield []; return; }
  for (let i = from; i <= xs.length - k; i++) for (const rest of pick(xs, k - 1, i + 1)) yield [xs[i]!, ...rest];
}
/** All versions of the question with exactly k numbers changed. */
function* changes(q: Question, k: number, keep: Keep, limit: number): Generator<Numbers> {
  const home = original(q);
  const free = q.slots.filter((s) => !keep.hold?.includes(s.name)).map((s) => ({
    name: s.name,
    values: choices(s, limit).filter((v) => !Rat.of(v).eq(Rat.of(s.value)) && (!keep.digits || digitsOf(v) === digitsOf(s.value))),
  }));
  for (const set of pick(free, k)) {
    if (set.some((s) => !s.values.length)) continue;
    const idx = set.map(() => 0);
    for (;;) {
      const n = { ...home };
      set.forEach((s, i) => { n[s.name] = s.values[idx[i]!]!; });
      yield n;
      let j = 0;
      while (j < idx.length && ++idx[j]! >= set[j]!.values.length) idx[j++] = 0;
      if (j === idx.length) break;
    }
  }
}

/**
 * The smallest change that catches every wrong method. It tries all versions with one number changed, then all with two,
 * and so on, and stops at the first size that works. Within a size it takes the nearest numbers. A good version also has
 * a simple answer (not 0 or 1) that every method can at least attempt. If nothing catches every method, it returns the
 * version that catches the most.
 */
export function repair(q: Question, keep: Keep = {}, cap = Math.round(40_000 * Math.min(1, 12 / q.methods.length))): Fix | null {
  const home = original(q), before = tryRun(q.right, envOf(home));
  const wasInt = before instanceof Rat && before.isInt();
  let best: { n: Numbers; report: Report; score: number[] } | null = null, tried = 0, proved = true;
  const look = (n: Numbers, changed: number) => {
    const env = envOf(n);
    if (!keepsRules(q, env)) return;
    const a = tryRun(q.right, env);
    if (a === null || (a instanceof Rat && wasInt && !a.isInt()) || (keep.answer && !sameValue(a, before!))) return;
    const r = check(q, n);
    const seen = r.outcomes.filter((o) => o.method.source !== 'code');
    const wrong = seen.filter((o) => !o.lucky).map((o) => String(o.answer));
    const score = [
      r.lucky,
      a instanceof Rat && a.isInt() && (a.n === 0n || a.n === 1n) ? 1 : 0,
      seen.filter((o) => o.answer === null).length,
      a instanceof Rat && a.d > 12n ? 1 : 0,
      changed, distance(q, n), wrong.length - new Set(wrong).size,
    ];
    if (!best || less(score, best.score)) best = { n, report: r, score };
  };
  look(home, 0);
  for (let k = 0; k <= q.slots.length; k++) {
    if (k) {
      let left = Math.floor(cap / 2 ** (k - 1));
      const limit = k === 1 ? 2000 : k === 2 ? 200 : k === 3 ? 30 : 12;
      if (k > 1 && q.slots.some((s) => choices(s, limit + 1).length > limit)) proved = false;
      for (const n of changes(q, k, keep, limit)) {
        if (left-- <= 0) { proved = false; break; }
        tried++; look(n, k);
      }
    }
    if (best && (best as { score: number[] }).score.slice(0, 4).every((x) => x === 0)) break;
  }
  if (!best) return null;
  const { n, report, score } = best as { n: Numbers; report: Report; score: number[] };
  return { numbers: n, report, changed: score[4]!, tellsApart: score[6] === 0 && report.lucky === 0, tried, proved: proved && report.lucky === 0 };
}
/** The nearest numbers that would let a wrong method through. Shown when a question is already fine, so the danger can be seen. */
export function trap(q: Question): { numbers: Numbers; report: Report } | null {
  let best: { numbers: Numbers; report: Report; far: number } | null = null;
  for (let k = 1; k <= Math.min(2, q.slots.length) && !best; k++) {
    let left = 20_000;
    for (const n of changes(q, k, {}, k === 1 ? 2000 : 140)) {
      if (left-- <= 0) break;
      const env = envOf(n);
      if (!keepsRules(q, env) || tryRun(q.right, env) === null) continue;
      const far = distance(q, n);
      if (best && far >= (best as { far: number }).far) continue;
      const report = check(q, n);
      if (report.lucky) best = { numbers: n, report, far };
    }
  }
  return best;
}
function less(a: number[], b: number[]) {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i]! < b[i]!;
  return false;
}

export interface SheetRow { method: Method; marks: boolean[]; score: number }
/** One worksheet, one row per wrong method: how many marks would it collect? */
export function sheet(q: Question, sets: Numbers[]): SheetRow[] {
  const reports = sets.map((n) => check(q, n));
  return q.methods.map((method, i) => {
    const marks = reports.map((r) => r.outcomes[i]!.lucky);
    return { method, marks, score: marks.filter(Boolean).length };
  }).sort((a, b) => b.score - a.score);
}

export const show = (v: Value | null) => (v === null ? 'gets stuck' : v instanceof Rat ? pretty(v) : v);
/** Finite decimals stay decimals when asked; everything else is a fraction. */
export const pretty = (r: Rat, decimal = false) => (decimal && !r.isInt() && 10n ** 6n % r.d === 0n ? String(r.toNumber()) : r.toString());

/**
 * Some topics cannot be tested with one question: "more digits is bigger" and "fewer digits is bigger" cover both answers.
 * Finds the smallest set of questions (up to three) in which every wrong method fails at least once.
 */
export function cover(q: Question, cap = 6000): { sets: Numbers[]; missed: Method[] } {
  const full = (1 << q.methods.length) - 1;
  const byMask = new Map<number, { n: Numbers; far: number }>();
  const home = original(q);
  for (const n of combos(q, cap)) {
    const env = envOf(n);
    if (!keepsRules(q, env) || tryRun(q.right, env) === null) continue;
    const mask = check(q, n).outcomes.reduce((t, o, i) => (o.lucky ? t : t | (1 << i)), 0);
    const far = q.slots.reduce((t, s) => t + Math.abs(+n[s.name]! - +home[s.name]!) / (Math.abs(+home[s.name]!) || 1), 0)
      + q.slots.filter((s) => n[s.name] !== home[s.name]).length;
    const old = byMask.get(mask);
    if (!old || far < old.far) byMask.set(mask, { n, far });
  }
  const all = [...byMask].map(([mask, v]) => ({ mask, ...v }));
  let best: { mask: number; sets: Numbers[]; far: number } = { mask: 0, sets: [], far: 0 };
  const count = (x: number) => { let c = 0; for (; x; x &= x - 1) c++; return c; };
  const consider = (...xs: typeof all) => {
    const mask = xs.reduce((t, x) => t | x.mask, 0), far = xs.reduce((t, x) => t + x.far, 0);
    const c = count(mask) - count(best.mask);
    if (c > 0 || (c === 0 && xs.length === best.sets.length && far < best.far)) best = { mask, sets: xs.map((x) => x.n), far };
  };
  for (const a of all) consider(a);
  if (best.mask !== full) for (const a of all) for (const b of all) consider(a, b);
  if (best.mask !== full) for (const a of all) for (const b of all) for (const c of all) consider(a, b, c);
  return { sets: best.sets, missed: q.methods.filter((_, i) => !(best.mask & (1 << i))) };
}

/** The next numbers when one slot is nudged up or down, skipping any that break the rules. */
export function nudge(q: Question, n: Numbers, slot: string, dir: 1 | -1): Numbers {
  const s = q.slots.find((x) => x.name === slot)!;
  const list = choices(s, 2000).sort((a, b) => +a - +b);
  let i = list.findIndex((v) => Rat.of(v).eq(Rat.of(n[slot]!)));
  for (i += dir; i >= 0 && i < list.length; i += dir) {
    const next = { ...n, [slot]: list[i]! }, env = envOf(next);
    if (keepsRules(q, env) && tryRun(q.right, env) !== null) return next;
  }
  return n;
}

export type Kind = 'fair' | 'unfair' | 'none';
/** What happens to the question at every value of one number, while the others stay where they are. */
export function landscape(q: Question, n: Numbers, name: string): { v: string; kind: Kind }[] {
  const s = q.slots.find((x) => x.name === name)!;
  return choices(s, 2000).sort((a, b) => +a - +b).map((v) => {
    const x = { ...n, [name]: v }, env = envOf(x);
    if (!keepsRules(q, env) || tryRun(q.right, env) === null) return { v, kind: 'none' as const };
    return { v, kind: check(q, x).lucky ? ('unfair' as const) : ('fair' as const) };
  });
}
