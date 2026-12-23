/** The plain version we compare ourselves with: ask the AI alone to fix the numbers, then let code mark its work. */
import { z } from 'zod';
import { NotReadable } from './ai.js';
import { check, envOf, fill, keepsRules, original, type Method, type Numbers, type Question } from './check.js';
import { tryRun } from './lang.js';

export const PLAIN_PROMPT = `You help a maths teacher. Some pupils use a wrong method and still get the right answer, so the question gives them full marks they did not earn.
Change the numbers in the question so that no wrong method gives the right answer. Change as few numbers as you can. Keep the wording and keep the question sensible for the same age.
Return only JSON: {"numbers": {"a": "12", "b": "20"}} with a value for every number that has a letter below.`;

export function plainAsk(q: Question, told: boolean): string {
  const n = original(q);
  return [
    `Question: ${fill(q.text, n)}`,
    `Numbers you may change: ${q.slots.map((s) => `${s.name} = ${s.value} (from ${s.min} to ${s.max}, in steps of ${s.step})`).join('; ')}`,
    // The same rules our own search obeys, so a repair is never marked down for something it was not told.
    ...(q.rules.length ? [`These must stay true: ${q.rules.join('; ')} (gcd is the highest common factor, mod is the remainder)`] : []),
    ...(told ? [`Wrong methods to stop: ${q.methods.map((m) => `${m.name} (${fill(m.working, n)})`).join('; ')}`] : []),
  ].join('\n');
}
const Reply = z.object({ numbers: z.record(z.string(), z.union([z.string(), z.number()]).transform(String)) });
export function readPlain(raw: unknown, q: Question): Numbers {
  const p = Reply.safeParse(raw);
  if (!p.success || q.slots.some((s) => !/^-?\d{1,4}(\.\d{1,3})?$/.test(p.data.numbers[s.name] ?? ''))) throw new NotReadable('The AI did not send numbers.');
  return Object.fromEntries(q.slots.map((s) => [s.name, p.data.numbers[s.name]!]));
}
export type Verdict = { kind: 'fixed' } | { kind: 'leaks'; methods: Method[] } | { kind: 'broken'; why: string };
/** Code marks the AI's repair with the same methods we use on ourselves. */
export function judge(q: Question, n: Numbers): Verdict {
  const env = envOf(n);
  if (q.slots.some((s) => +n[s.name]! < +s.min || +n[s.name]! > +s.max)) return { kind: 'broken', why: 'a number is outside the range it was given' };
  if (!keepsRules(q, env) || tryRun(q.right, env) === null) return { kind: 'broken', why: 'the question no longer makes sense with these numbers' };
  const lucky = check(q, n).outcomes.filter((o) => o.lucky).map((o) => o.method);
  return lucky.length ? { kind: 'leaks', methods: lucky } : { kind: 'fixed' };
}
