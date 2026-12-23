/** Can the AI read a question? Sends each test question to the live site and marks the reply with our engine. */
import set from '../../eval/questions.json';
import { check, original, type Question, type Rejected } from '../engine/check.js';

export interface Row { id: number; ask: string; answer?: string; trap?: string; refuse?: boolean; status: number; got?: string; ok: boolean; wrongShown: boolean; lucky: string[]; trapFound?: boolean; kept: number; rejected: string[]; model?: string; tries?: number; error?: string; ms: number; reply?: Question }
export const SET = set.questions as { id: number; ask: string; answer?: string; trap?: string; refuse?: boolean }[];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function readTest(site: string, each: (r: Row) => void = () => {}, gap = 7_000) {
  const rows: Row[] = [];
  for (const q of SET) {
    const t = Date.now();
    let status = 0, d: { question?: Question; rejected?: Rejected[]; model?: string; tries?: number; error?: string } = {};
    try {
      const r = await fetch(`${site}/api/question`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ question: q.ask }) });
      status = r.status; d = await r.json();
    } catch (e) { d = { error: String(e) }; }
    const report = d.question && check(d.question, original(d.question)), got = report && String(report.answer);
    const lucky = report?.outcomes.filter((o) => o.lucky).map((o) => o.method.name) ?? [];
    const row: Row = {
      ...q, status, got, ok: q.refuse ? status === 422 : got === q.answer, wrongShown: got !== undefined && got !== q.answer, lucky, trapFound: q.trap ? lucky.length > 0 : undefined,
      kept: d.question?.methods.length ?? 0, rejected: d.rejected?.map((x) => `${x.method.name}: ${x.reason}`) ?? [], model: d.model, tries: d.tries, error: d.error, ms: Date.now() - t, reply: d.question,
    };
    rows.push(row); each(row);
    if (q !== SET.at(-1)) await wait(Math.max(0, gap - row.ms));
  }
  const n = (f: (r: Row) => unknown) => rows.filter(f).length;
  return { when: new Date().toISOString(), total: { handled: n((r) => r.ok), of: rows.length, wrongAnswerShown: n((r) => r.wrongShown), trapFound: n((r) => r.trapFound), trapOf: n((r) => r.trap), methodsKept: rows.reduce((t, r) => t + r.kept, 0), methodsRejected: rows.reduce((t, r) => t + r.rejected.length, 0) }, rows };
}
