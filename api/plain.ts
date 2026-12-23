import { z } from 'zod';
import { envOf, keepsRules } from '../src/engine/check.js';
import { tryRun } from '../src/engine/lang.js';
import { READY } from '../src/engine/library.js';
import { judge, plainAsk, PLAIN_PROMPT, readPlain } from '../src/engine/plain.js';
import { askGemini, Busy, json, tooFast } from '../src/server/gemini.js';

const Body = z.object({ id: z.string().max(20), numbers: z.record(z.string(), z.string().regex(/^-?\d{1,4}(\.\d{1,3})?$/)), told: z.boolean().default(false) });
/** Asks the AI alone to fix a ready question. Only our own questions, so nobody can use this to chat with the model. */
export async function POST(req: Request): Promise<Response> {
  if (tooFast(req, 12)) return json(429, { error: 'That is a lot of tries in a minute. Please wait a little.' });
  const b = Body.safeParse(await req.json().catch(() => null));
  const base = b.success && READY.find((r) => r.id === b.data.id)?.question;
  if (!b.success || !base || base.slots.some((s) => b.data.numbers[s.name] === undefined)) return json(400, { error: 'Please pick one of the ready questions.' });
  const q = { ...base, slots: base.slots.map((s) => ({ ...s, value: b.data.numbers[s.name]! })) };
  const env = envOf(Object.fromEntries(q.slots.map((s) => [s.name, s.value])));
  if (!keepsRules(q, env) || tryRun(q.right, env) === null) return json(400, { error: 'These numbers do not fit the question.' });
  try {
    const { value: numbers, model } = await askGemini(PLAIN_PROMPT, plainAsk(q, b.data.told), (r) => readPlain(r, q));
    return json(200, { numbers, verdict: judge(q, numbers), model });
  } catch (e) { return json(e instanceof Busy ? 503 : 422, { error: (e as Error).message }); }
}
