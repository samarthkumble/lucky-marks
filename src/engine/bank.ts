/** Questions that come from a question bank as a formula and its numbers, with no AI. Used by the big audit and by the page. */
import { screen, simpleSums, type Method, type Question, type Slot } from './check.js';
import { tryRun } from './lang.js';
import { envOf } from './check.js';
import { Rat } from './rational.js';

export const places = (v: string) => (v.split('.')[1] ?? '').length;
/** The right sum in slots a, b, c, and the number for each slot. A number may move by up to half its size. */
export function bankQuestion(right: string, numbers: string[]): Question {
  const slots: Slot[] = numbers.map((value, i) => {
    const p = places(value), unit = 10 ** -p, v = +value, near = Math.max(3 * unit, v * 0.5);
    return { name: 'abcdefghijklmnopqrstuvwxyz'[i]!, value, step: unit.toFixed(p), min: Math.max(unit, v - near).toFixed(p), max: (v + near).toFixed(p) };
  });
  const rules = [`${right} > 0`], got = tryRun(right, envOf(Object.fromEntries(slots.map((s) => [s.name, s.value]))));
  if (got instanceof Rat && got.isInt() && got.n > 2n) rules.push(`${right} != 1`);
  return { text: slots.map((s) => `{${s.name}}`).join(' '), topic: '', slots, right, rules, methods: [] };
}
/** Every one-step sum and copied number that is not the right working in disguise. */
export function shortcuts(q: Question): Method[] {
  const val = (k: string) => q.slots.find((s) => s.name === k)?.value;
  // 5 + 5 + 5 and 5 x 3 are the same right working, so that product is not a shortcut. Times or divided by 1 is only copying.
  const again = /^(\w)(?: ?\+ ?\1)+$/.exec(q.right), count = again ? q.right.split('+').length : 0;
  return screen({ ...q, methods: simpleSums(q) }, 400).kept.filter((x) => {
    const [, l, op, k] = /^(\w) ([*/]) (\w)$/.exec(x.code) ?? [];
    if (!l || !k) return true;
    if ((val(l) === '1' && op === '*') || val(k) === '1') return false;
    return !(again && op === '*' && [l, k].includes(again[1]!) && +val(l === again[1] ? k : l)! === count);
  });
}
