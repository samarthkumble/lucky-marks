/**
 * How many real school problems give full marks to a wrong one-step sum? The rules are in eval/BIG-AUDIT.md.
 * Usage: npm run audit:all -- path/to/ASDiv.xml
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { check, original, repair, type Question } from '../src/engine/check.js';
import { bankQuestion, places, shortcuts } from '../src/engine/bank.js';
import { tryRun } from '../src/engine/lang.js';
import { envOf, keepsRules } from '../src/engine/check.js';
import { Rat } from '../src/engine/rational.js';
import { dice } from './second-opinion.js';

/** Every flagged problem was read, twice. In these the "shortcut" is right thinking, so they are not counted. */
const RIGHT_AFTER_ALL: Record<string, string> = {
  'nluds-0018': 'zero fewer than a number is that number', 'nluds-0020': 'zero fewer than a number is that number',
  'nluds-0609': 'four stamps at one price is price times four', 'nluds-1698': 'four bags cost twice as much as two',
  'nluds-2184': 'lose 5 and win 10 is up by 5', 'nluds-0687': '2 + 3 cancels the 5 taken out', 'nluds-0691': '2 + 3 cancels the 5 left',
  'nluds-1003': 'the two halves cancel, which leaves the 16', 'nluds-1511': 'always true for squares with a side of 2',
  'nluds-2226': 'the last step of the right working', 'nluds-2228': 'the last step of the right working', 'nluds-2259': 'the last step of the right working',
};
const SMALL = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const TENS = ' ,,twenty,thirty,forty,fifty,sixty,seventy,eighty,ninety'.split(',').map((x) => x.trim());
/** Every number in the text, as digits or as a word up to nine hundred ninety-nine. */
export function numbersIn(text: string): string[] {
  const out: string[] = [];
  const word = `(?:${TENS.filter(Boolean).join('|')})(?:[- ](?:${SMALL.slice(1, 10).join('|')}))?|${[...SMALL].reverse().join('|')}`;
  const hundreds = new RegExp(`\\b(${SMALL.slice(1, 10).join('|')}) hundred(?: (?:and )?(${word}))?\\b`, 'g');
  const value = (t: string) => { const [x, y] = t.split(/[- ]/) as [string, string?]; return SMALL.includes(x) ? SMALL.indexOf(x) : TENS.indexOf(x) * 10 + (y ? SMALL.indexOf(y) : 0); };
  const plain = text.toLowerCase().replace(hundreds, (_, h: string, rest?: string) => String(SMALL.indexOf(h) * 100 + (rest ? value(rest) : 0)));
  for (const m of plain.matchAll(new RegExp(`\\d[\\d,]*(?:\\.\\d+)?|\\.\\d+|\\b(?:${word})\\b`, 'g'))) {
    const t = m[0];
    if (/^[\d.]/.test(t)) { out.push(Rat.of(t.replace(/,(?=\d{3})/g, '').replace(/,$/, '').replace(/^\./, '0.')).toNumber().toString()); continue; }
    out.push(String(value(t)));
  }
  return [...new Set(out)];
}
export interface Row { id: string; grade: number; right: string; numbers: string[]; answer: string; sums: string[]; copies: string[]; fix: string[] | null; changed: number; chance: number }

export function toQuestion(body: string, formula: string, answer: string): Question | null {
  const f = /^([^=;:<>]+)=\s*(-?[\d.,]+)\s*%?\s*$/.exec(formula.replace(/\[/g, '(').replace(/\]/g, ')').replace(/\s+/g, ' ').trim()), a = /^\s*\$?(-?[\d,]*\.?\d+)/.exec(answer);
  if (!f || !a || f[1]!.includes('^') || /[a-zA-Z]/.test(f[1]!.replace(/GCD|LCM/g, ''))) return null;
  const inText = numbersIn(body), used = new Map<string, string>(), names = 'abcdefghijklmnopqrstuvwxyz';
  // A comma inside GCD(12,18) separates two numbers. Anywhere else it is part of one, as in 1,200.
  const number = /GCD|LCM/.test(f[1]!) ? /\d+(?:\.\d+)?/g : /\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?|\.\d+/g;
  const right = f[1]!.replace(/GCD/g, '#').replace(/LCM/g, '~').replace(number, (t) => {
    const v = String(+t.replace(/,/g, ''));
    if (!inText.includes(v)) return ` ${v} `; // a number the student has to know
    if (!used.has(v)) used.set(v, names[used.size]!);
    return ` ${used.get(v)} `;
  }).replace(/#/g, 'gcd').replace(/~/g, 'lcm').replace(/\s+/g, ' ').trim();
  if (!used.size) return null;
  for (const v of inText) if (!used.has(v) && used.size < 8) used.set(v, names[used.size]!);
  const q = bankQuestion(right, [...used.keys()]);
  const got = tryRun(right, envOf(original(q)));
  if (!(got instanceof Rat) || Math.abs(got.toNumber() - +a[1]!.replace(/,/g, '')) > 1e-9 || got.n <= 0n) return null;
  return q;
}

function chance(q: Question, roll: () => number): number {
  const was = check(q, original(q)).answer as Rat;
  let all = 0, hit = 0;
  for (let i = 0; i < 4000 && all < 200; i++) {
    const n = Object.fromEntries(q.slots.map((s) => {
      const p = places(s.value), unit = 10 ** -p, w = Math.max(3 * unit, +s.value * 0.25);
      const v = +s.value + (Math.floor(roll() * (2 * Math.round(w / unit) + 1)) - Math.round(w / unit)) * unit;
      return [s.name, Math.max(unit, v).toFixed(p)];
    }));
    if (new Set(Object.values(n)).size < q.slots.length) continue;
    const env = envOf(n);
    if (!keepsRules(q, env)) continue;
    const a = tryRun(q.right, env);
    if (!(a instanceof Rat) || (was.isInt() && !a.isInt())) continue;
    all++; if (check(q, n).lucky) hit++;
  }
  return all < 30 ? -1 : hit / all;
}

if (process.argv[1]?.endsWith('audit-all.ts')) {
  const xml = readFileSync(process.argv[2]!, 'utf8').replace(/&#8217;/g, "'").replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  const roll = dice(24), rows: Row[] = [], left: Record<string, number> = {}, start = Date.now();
  let total = 0, search = 0;
  for (const m of xml.matchAll(/<Problem ID="([^"]+)" Grade="(\d+)"[^>]*>([\s\S]*?)<\/Problem>/g)) {
    total++;
    const get = (t: string) => new RegExp(`<${t}>([\\s\\S]*?)</${t}>`).exec(m[3]!)?.[1] ?? '';
    const q = toQuestion(`${get('Body')} ${get('Question')}`, get('Formula'), get('Answer'));
    if (!q) { if (process.argv[3] === 'why') console.error(`${m[1]} | ${get('Formula')} | ${get('Answer')}`); left[get('Solution-Type')] = (left[get('Solution-Type')] ?? 0) + 1; continue; }
    q.methods = shortcuts(q);
    if (RIGHT_AFTER_ALL[m[1]!]) q.methods = [];
    const home = original(q), r = check(q, home), lucky = r.outcomes.filter((o) => o.lucky).map((o) => o.method.code);
    const t = Date.now(), f = lucky.length ? repair(q) : null; search += Date.now() - t;
    const ok = f && f.report.lucky === 0;
    rows.push({ id: m[1]!, grade: +m[2]!, right: q.right, numbers: q.slots.map((s) => s.value), answer: String(r.answer), sums: lucky.filter((c) => c.length > 1), copies: lucky.filter((c) => c.length === 1), fix: ok ? q.slots.map((s) => f.numbers[s.name]!) : null, changed: ok ? f.changed : 0, chance: +chance(q, roll).toFixed(3) });
  }
  const n = rows.length, sum = rows.filter((r) => r.sums.length), copy = rows.filter((r) => r.copies.length), any = rows.filter((r) => r.sums.length || r.copies.length), fair = rows.filter((r) => r.chance >= 0);
  const factor = rows.filter((r) => /gcd|lcm/.test(r.right)), red = (rs: Row[]) => rs.filter((r) => r.sums.length || r.copies.length).length;
  // Times when the numbers share nothing, or copying when one number goes into the other, is right for a child who knows why.
  const knows = factor.filter((r) => (r.sums.length || r.copies.length) && r.sums.every((c) => /^lcm/.test(r.right) && /\*/.test(c) && r.right.includes(c[0]!) && r.right.includes(c.at(-1)!)));
  const lcm = factor.filter((r) => r.right.startsWith('lcm')).filter((r) => r.right === 'lcm( a , b )' || r.right === 'lcm( a, b )' || /^lcm\( ?a ?, ?b ?\)$/.test(r.right));
  const out = {
    source: 'ASDiv, Miao, Liang and Su, ACL 2020, https://github.com/chaochun/nlu-asdiv-dataset, CC BY-NC 4.0', rules: 'eval/BIG-AUDIT.md', problems: total, used: n, leftOut: left,
    wrongSumGetsFullMarks: sum.length, copyingGetsFullMarks: copy.length, either: any.length,
    byGrade: Object.fromEntries([1, 2, 3, 4, 5, 6].map((g) => [g, { used: rows.filter((r) => r.grade === g).length, either: any.filter((r) => r.grade === g).length, sum: sum.filter((r) => r.grade === g).length }])),
    factorsAndMultiples: { used: factor.length, either: red(factor), rightIfTheChildKnowsWhy: knows.length }, allOthers: { used: n - factor.length, either: red(rows) - red(factor) },
    lcmOfTwoNumbers: { questions: lcm.length, multiplyingGetsFullMarks: lcm.filter((r) => r.sums.includes('a * b')).length },
    takenOutAfterReading: RIGHT_AFTER_ALL,
    repaired: any.filter((r) => r.fix).length, withOneNumber: any.filter((r) => r.changed === 1).length, notRepaired: any.filter((r) => !r.fix).map((r) => r.id),
    chance: { questions: fair.length, real: +(fair.filter((r) => r.sums.length || r.copies.length).length / fair.length).toFixed(3), random: +(fair.reduce((t, r) => t + r.chance, 0) / fair.length).toFixed(3) },
    seconds: { all: +((Date.now() - start) / 1000).toFixed(1), repairs: +(search / 1000).toFixed(1) }, rows,
  };
  writeFileSync('data/big-audit.json', `${JSON.stringify({ ...out, rows: undefined }, null, 1).slice(0, -2)},\n "rows": [\n${rows.map((r) => `  ${JSON.stringify(r)}`).join(',\n')}\n ]\n}\n`);
  // The page needs only the flagged ones, and how many there are in each grade.
  writeFileSync('data/bank.json', JSON.stringify({ problems: total, used: n, grades: Object.fromEntries([1, 2, 3, 4, 5, 6].map((g) => [g, rows.filter((r) => r.grade === g).map((r) => (r.sums.length || r.copies.length ? '1' : '0')).join('')])), chance: out.chance, factors: out.factorsAndMultiples, others: out.allOthers,
    flagged: any.map((r) => ({ id: r.id, grade: r.grade, right: r.right, numbers: r.numbers })) }));
  console.log({ ...out, rows: undefined });
}
