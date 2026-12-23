/** Can the AI read a question? Sends eval/questions.json to a live site and marks the replies.  Usage: npm run eval:read -- https://site */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { check, original, type Question, type Rejected } from '../src/engine/check.js';
const site = process.argv[2]!, name = process.argv[3] ?? 'read-1';
const set = JSON.parse(readFileSync('eval/questions.json', 'utf8')) as { questions: { id: number; ask: string; answer?: string; trap?: string; refuse?: boolean }[] };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
interface Row { id: number; ask: string; answer?: string; trap?: string; ok: boolean; wrongShown: boolean; trapFound?: boolean; kept: number; rejected: string[]; model?: string; ms: number; [k: string]: unknown }
const rows: Row[] = [];
for (const q of set.questions) {
  const t = Date.now();
  const r = await fetch(`${site}/api/question`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ question: q.ask }) });
  const d = await r.json() as { question?: Question; rejected?: Rejected[]; model?: string; tries?: number; error?: string };
  const got = d.question && String(check(d.question, original(d.question)).answer);
  const lucky = d.question ? check(d.question, original(d.question)).outcomes.filter((o) => o.lucky).map((o) => o.method.name) : [];
  rows.push({ ...q, status: r.status, got, ok: q.refuse ? r.status === 422 : got === q.answer, wrongShown: !!got && got !== q.answer, lucky, trapFound: q.trap ? lucky.length > 0 : undefined,
    kept: d.question?.methods.length ?? 0, rejected: d.rejected?.map((x) => `${x.method.name}: ${x.reason}`) ?? [], model: d.model, tries: d.tries, error: d.error, ms: Date.now() - t, reply: d.question });
  const x = rows.at(-1)!;
  console.log(x.ok ? 'ok  ' : 'MISS', q.id, q.ask.slice(0, 50), '|', got ?? d.error, '| lucky:', lucky.join('; ') || '-', '| rejected', x.rejected.length, x.model ?? '', `${x.ms} ms`);
  await wait(Math.max(0, 7_000 - (Date.now() - t)));
}
const n = (f: (r: (typeof rows)[number]) => unknown) => rows.filter(f).length;
const total = { handled: `${n((r) => r.ok)} of ${rows.length}`, wrongAnswerShown: n((r) => r.wrongShown), trapFound: `${n((r) => r.trapFound)} of ${n((r) => r.trap)}`, methodsKept: rows.reduce((t, r) => t + r.kept, 0), methodsRejected: rows.reduce((t, r) => t + r.rejected.length, 0) };
mkdirSync('eval/results', { recursive: true });
writeFileSync(`eval/results/${name}.json`, JSON.stringify({ when: new Date().toISOString(), total, rows }, null, 1));
console.log(total);
