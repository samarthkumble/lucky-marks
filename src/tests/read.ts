/** Can the AI read a question? Sends each test question to the live site and marks the reply with our engine. */
import first from '../../eval/questions.json';
import second from '../../eval/questions-2.json';
import third from '../../eval/questions-3.json';
import { check, original, type Question, type Rejected } from '../engine/check.js';

export interface Row { id: number; ask: string; answer?: string; trap?: string; refuse?: boolean; status: number; got?: string; ok: boolean; wrongShown: boolean; lucky: string[]; trapFound?: boolean; kept: number; rejected: string[]; model?: string; tries?: number; twice?: boolean; error?: string; ms: number; reply?: Question }
type Ask = { id: number; ask: string; answer?: string; trap?: string; refuse?: boolean };
/** Sets 1 and 2 were used to find and fix problems. Set 3 was written afterwards, run once, and is the score we report. */
export const SETS: Record<1 | 2 | 3, Ask[]> = { 1: first.questions, 2: second.questions, 3: third.questions };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function readTest(site: string, which: 1 | 2 | 3, each: (r: Row) => void = () => {}, gap = 7_000) {
  const rows: Row[] = [], SET = SETS[which];
  for (const q of SET) {
    const t = Date.now();
    let status = 0, d: { question?: Question; rejected?: Rejected[]; model?: string; tries?: number; twice?: boolean; error?: string } = {};
    try {
      const r = await fetch(`${site}/api/question`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ question: q.ask }) });
      status = r.status; d = await r.json();
    } catch (e) { d = { error: String(e) }; }
    const report = d.question && check(d.question, original(d.question)), got = report && String(report.answer);
    const lucky = report?.outcomes.filter((o) => o.lucky).map((o) => (o.method.source === 'code' ? `${o.method.name}: ${o.method.code}` : o.method.name)) ?? [];
    const row: Row = {
      ...q, status, got, ok: q.refuse ? status === 422 : got === q.answer, wrongShown: got !== undefined && got !== q.answer, lucky, trapFound: q.trap ? lucky.length > 0 : undefined,
      kept: d.question?.methods.filter((m) => m.source === 'ai').length ?? 0, rejected: d.rejected?.map((x) => `${x.method.name}: ${x.reason}`) ?? [], model: d.model, tries: d.tries, twice: d.twice, error: d.error, ms: Date.now() - t, reply: d.question,
    };
    rows.push(row); each(row);
    if (q !== SET.at(-1)) await wait(Math.max(0, gap - row.ms));
  }
  // trapFound counts any wrong method that got full marks. Whether it is the one we had in mind is checked by reading.
  const n = (f: (r: Row) => unknown) => rows.filter(f).length;
  return { when: new Date().toISOString(), set: which, total: { handled: n((r) => r.ok), of: rows.length, wrongAnswerShown: n((r) => r.wrongShown), trapFound: n((r) => r.trapFound), trapOf: n((r) => r.trap), readTwice: n((r) => r.twice), methodsKept: rows.reduce((t, r) => t + r.kept, 0), methodsRejected: rows.reduce((t, r) => t + r.rejected.length, 0) }, rows };
}
