/**
 * Plain AI against ours, on the same faulty questions and marked by the same wrong methods.
 * The questions: every different real HCF pair that lets a wrong method through (numbers up to 60), plus 14 from other topics.
 * Two plain versions: the AI is told only that wrong methods get through, or it is also given the list of wrong methods.
 */
import audit from '../../data/hcf-audit.json';
import { READY } from '../engine/library.js';
import { check, original, repair, type Numbers } from '../engine/check.js';
import type { Verdict } from '../engine/plain.js';

const seen = new Set<string>();
const items: { id: string; n: Numbers }[] = audit.rows
  .filter((r) => r.lucky.length && r.b <= 60 && !seen.has(`${r.a},${r.b}`) && seen.add(`${r.a},${r.b}`))
  .map((r) => ({ id: 'hcf', n: { a: `${r.a}`, b: `${r.b}` } }));
const MORE: [string, string, ...number[][]][] = [
  ['cancel', 'ab', [16, 64], [19, 95], [26, 65], [49, 98]], ['area', 'ab', [3, 6], [4, 4]], ['gap', 'bcd', [10, 9, 15]],
  ['average', 'abc', [4, 6, 8], [10, 15, 20], [3, 6, 9]], ['percent', 'ab', [10, 90], [10, 50], [20, 50]], ['square', 'a', [2]],
];
for (const [id, keys, ...sets] of MORE) for (const x of sets) items.push({ id, n: Object.fromEntries([...keys].map((k, i) => [k, `${x[i]}`])) });
export const FAULTY = items.map((it) => {
  const base = READY.find((r) => r.id === it.id)!.question;
  return { ...it, q: { ...base, slots: base.slots.map((s) => ({ ...s, value: it.n[s.name]! })) } };
}).filter((it) => check(it.q, original(it.q)).lucky > 0);

export interface Try { numbers?: Numbers; kind: 'fixed' | 'leaks' | 'broken' | 'no answer'; leaks?: string[]; why?: string; model?: string; error?: string }
export interface Row { id: string; n: Numbers; ours: { numbers: Numbers; lucky: number; changed: number; proved: boolean }; plain: Try; told: Try }
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function plainTest(site: string, each: (r: Row) => void = () => {}, gap = 6_000) {
  const rows: Row[] = [];
  const once = async (id: string, n: Numbers, told: boolean): Promise<Try> => {
    let out: Try = { kind: 'no answer' };
    for (let k = 0; k < 3 && out.kind === 'no answer'; k++) {
      const t = Date.now();
      if (k) await wait(20_000);
      try {
        const d = await (await fetch(`${site}/api/plain`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, numbers: n, told }) })).json() as { numbers?: Numbers; verdict?: Verdict; model?: string; error?: string };
        out = { numbers: d.numbers, kind: d.verdict?.kind ?? 'no answer', leaks: d.verdict?.kind === 'leaks' ? d.verdict.methods.map((m) => m.name) : undefined, why: d.verdict?.kind === 'broken' ? d.verdict.why : undefined, model: d.model, error: d.error };
      } catch (e) { out = { kind: 'no answer', error: String(e) }; }
      await wait(Math.max(0, gap - (Date.now() - t)));
    }
    return out;
  };
  for (const it of FAULTY) {
    const f = repair(it.q)!;
    const row: Row = { id: it.id, n: it.n, ours: { numbers: f.numbers, lucky: f.report.lucky, changed: f.changed, proved: f.proved }, plain: await once(it.id, it.n, false), told: await once(it.id, it.n, true) };
    rows.push(row); each(row);
  }
  const count = (k: 'plain' | 'told') => Object.fromEntries((['fixed', 'leaks', 'broken', 'no answer'] as const).map((x) => [x, rows.filter((r) => r[k].kind === x).length]));
  return { when: new Date().toISOString(), total: { questions: rows.length, plain: count('plain'), told: count('told'), ours: { fixed: rows.filter((r) => r.ours.lucky === 0).length } }, rows };
}
