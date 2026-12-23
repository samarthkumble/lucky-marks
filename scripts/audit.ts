/**
 * How many real "highest common factor" questions can be passed by subtracting?
 * Uses ASDiv (Miao et al., 2020; CC BY-NC 4.0), which collects school questions from public sites. We publish only the
 * numbers in each question and its id, not its words.  Usage: npm run audit -- path/to/ASDiv.xml
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { READY } from '../src/engine/library.js';
import { check } from '../src/engine/check.js';

const xml = readFileSync(process.argv[2]!, 'utf8');
const q = READY.find((r) => r.id === 'hcf')!.question;
const rows: { id: string; site: string; a: number; b: number; answer: number; lucky: string[] }[] = [];
let skipped = 0;
for (const m of xml.matchAll(/<Problem ID="([^"]+)"[^>]*Source="([^"]*)"[^>]*>([\s\S]*?)<\/Problem>/g)) {
  const g = /GCD\((\d+), ?(\d+)\)/.exec(m[3]!), ans = /<Answer>\s*([\d.]+)/.exec(m[3]!);
  if (!g || !ans) continue;
  const [a, b] = [Math.min(+g[1]!, +g[2]!), Math.max(+g[1]!, +g[2]!)];
  const r = check(q, { a: `${a}`, b: `${b}` });
  if (String(r.answer) !== ans[1]) { skipped++; continue; } // asks for something else after finding the HCF
  rows.push({ id: m[1]!, site: m[2]!.replace(/^https?:\/\/(www\.)?/, ''), a, b, answer: +ans[1]!, lucky: r.outcomes.filter((o) => o.lucky).map((o) => o.method.id) });
}
const by = (id: string) => rows.filter((r) => r.lucky.includes(id)).length;
const distinct = [...new Map(rows.map((r) => [`${r.a},${r.b}`, r])).values()];
let base = 0, all = 0;
for (let a = 4; a <= 60; a++) for (let b = a + 1; b <= 60; b++) { const r = check(q, { a: `${a}`, b: `${b}` }); if (String(r.answer) === '1') continue; all++; if (r.outcomes[0]!.lucky) base++; }
const out = {
  source: 'ASDiv, Miao, Liang and Su, ACL 2020, https://github.com/chaochun/nlu-asdiv-dataset, CC BY-NC 4.0',
  questions: rows.length, skippedBecauseTheyAskSomethingElse: skipped,
  subtractGetsFullMarks: by('subtract'), smallerNumberGetsFullMarks: by('smaller'), anyLucky: rows.filter((r) => r.lucky.length).length,
  distinctPairs: distinct.length, distinctPairsSubtract: distinct.filter((r) => r.lucky.includes('subtract')).length,
  chance: { pairs: all, subtract: base, note: 'all pairs from 4 to 60 that share a factor' }, rows,
};
writeFileSync('data/hcf-audit.json', JSON.stringify(out, null, 1));
console.log({ ...out, rows: undefined });
