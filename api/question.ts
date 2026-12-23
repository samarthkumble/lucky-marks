import { accept, agrees, NotReadable, PROMPT, SECOND, secondAsk } from '../src/engine/ai.js';
import { askGemini, Busy, json, tooFast } from '../src/server/gemini.js';

/** Reads a teacher's question. The AI's reply only counts if it passes every check in accept(). */
export async function POST(req: Request): Promise<Response> {
  if (tooFast(req)) return json(429, { error: 'That is a lot of questions in a minute. Please wait a little.' });
  let typed: unknown;
  try { typed = (await req.json())?.question; } catch { return json(400, { error: 'Please send a question.' }); }
  if (typeof typed !== 'string' || typed.trim().length < 5) return json(400, { error: 'Please type a question first.' });
  if (typed.length > 300) return json(400, { error: 'Please keep it under 300 characters.' });
  if (!/\d/.test(typed)) return json(400, { error: 'This needs a question with numbers in it.' });
  const question = typed.trim();
  try {
    const first = await askGemini(PROMPT, `<question>\n${question}\n</question>`, (reply) => accept(reply, question));
    // The numbers are about to change, so the right method has to be right for other numbers too. A second reading, made
    // without seeing the first, must give the same answers. If they differ we stop. If nobody answers, we say so.
    const q = first.value.question;
    const second = await askGemini(SECOND, secondAsk(q), (reply) => agrees(q, reply), 9_000).catch(() => null);
    if (second && !second.value.same) throw new NotReadable('Two readings of your question gave different right answers, so we stopped. Try writing it more simply.');
    return json(200, { ...first.value, model: first.model, tries: first.tries, twice: !!second, second: second && { code: second.value.code, versions: second.value.versions } });
  } catch (e) { return json(e instanceof Busy ? 503 : 422, { error: (e as Error).message }); }
}
