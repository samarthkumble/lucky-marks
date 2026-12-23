import { accept, PROMPT } from '../src/engine/ai.js';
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
    const { value, model, tries } = await askGemini(PROMPT, `<question>\n${question}\n</question>`, (reply) => accept(reply, question));
    return json(200, { ...value, model, tries });
  } catch (e) { return json(e instanceof Busy ? 503 : 422, { error: (e as Error).message }); }
}
