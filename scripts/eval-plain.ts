/**
 * Plain AI against ours, on the same faulty questions and marked by the same wrong methods.
 * The questions: every different real HCF pair that subtracting can pass, plus 14 from other topics.
 * Two plain versions: the AI is told only that wrong methods get through, or it is also given the list of wrong methods.
 * Usage: npm run eval:plain -- https://site
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { READY } from '../src/engine/library.js';
import { check, original, repair, type Numbers } from '../src/engine/check.js';
import type { Verdict } from '../src/engine/plain.js';
const site = process.argv[2]!, name = process.argv[3] ?? 'plain-1';
const real = (JSON.parse(readFileSync('data/hcf-audit.json', 'utf8')) as { rows: { a: number; b: number; lucky: string[] }[] }).rows.filter((r) => r.lucky.length);
const seen = new Set<string>();
const items: { id: string; n: Numbers }[] = real.filter((r) => { const k = `${r.a},${r.b}`; return !seen.has(k) && seen.add(k); }).filter((r) => r.b <= 60).map((r) => ({ id: 'hcf', n: { a: `${r.a}`, b: `${r.b}` } }));
for (const [id, keys, ...sets] of [
  ['cancel', 'ab', [16, 64], [19, 95], [26, 65], [49, 98]], ['area', 'ab', [3, 6], [4, 4]], ['gap', 'bcd', [10, 9, 15]],
  ['average', 'abc', [4, 6, 8], [10, 15, 20], [3, 6, 9]], ['percent', 'ab', [10, 90], [10, 50], [20, 50]], ['square', 'a', [2]],
] as [string, string, ...number[][]][]) for (const x of sets) items.push({ id, n: Object.fromEntries([...keys].map((k, i) => [k, `${x[i]}`])) });
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const rows: Record<string, unknown>[] = [];
for (const it of items) {
  const base = READY.find((r) => r.id === it.id)!.question, q = { ...base, slots: base.slots.map((s) => ({ ...s, value: it.n[s.name]! })) };
  if (!check(q, original(q)).lucky) throw new Error(`not faulty: ${JSON.stringify(it)}`);
  const ours = repair(q)!, row: Record<string, unknown> = { ...it, ours: { numbers: ours.numbers, lucky: ours.report.lucky, changed: ours.changed, proved: ours.proved } };
  for (const told of [false, true]) {
    let d: { numbers?: Numbers; verdict?: Verdict; model?: string; error?: string } = {};
    for (let k = 0; k < 3 && !d.verdict; k++) {
      if (k) await wait(20_000);
      d = await (await fetch(`${site}/api/plain`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: it.id, numbers: it.n, told }) })).json() as typeof d;
      await wait(5_500);
    }
    row[told ? 'told' : 'plain'] = { numbers: d.numbers, kind: d.verdict?.kind ?? 'no answer', leaks: d.verdict?.kind === 'leaks' ? d.verdict.methods.map((m) => m.name) : undefined, why: d.verdict?.kind === 'broken' ? d.verdict.why : undefined, model: d.model, error: d.error };
  }
  rows.push(row);
  console.log(it.id, JSON.stringify(it.n), 'plain', JSON.stringify(row.plain), 'told', JSON.stringify(row.told), 'ours', JSON.stringify(ours.numbers), ours.report.lucky);
}
const n = (k: 'plain' | 'told', kind: string) => rows.filter((r) => (r[k] as { kind: string }).kind === kind).length;
const total = { questions: rows.length, plain: { fixed: n('plain', 'fixed'), leaks: n('plain', 'leaks'), broken: n('plain', 'broken'), noAnswer: n('plain', 'no answer') }, told: { fixed: n('told', 'fixed'), leaks: n('told', 'leaks'), broken: n('told', 'broken'), noAnswer: n('told', 'no answer') }, ours: { fixed: rows.filter((r) => (r.ours as { lucky: number }).lucky === 0).length } };
mkdirSync('eval/results', { recursive: true });
writeFileSync(`eval/results/${name}.json`, JSON.stringify({ when: new Date().toISOString(), total, rows }, null, 1));
console.log(JSON.stringify(total, null, 1));
