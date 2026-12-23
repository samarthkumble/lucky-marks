import { accept, NotReadable, PROMPT } from '../src/engine/ai.js';

const MODELS = (process.env.GEMINI_MODELS || 'gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-2.5-flash').split(',');
const hits = new Map<string, { n: number; at: number }>();
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export async function POST(req: Request): Promise<Response> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return json(503, { error: 'Reading new questions is switched off right now. The ready questions still work.' });
  const who = req.headers.get('x-forwarded-for')?.split(',')[0] ?? 'x';
  const h = hits.get(who);
  if (h && Date.now() - h.at < 60_000) { if (++h.n > 8) return json(429, { error: 'That is a lot of questions in a minute. Please wait a little.' }); }
  else { hits.set(who, { n: 1, at: Date.now() }); if (hits.size > 5000) hits.clear(); }

  let typed: unknown;
  try { typed = (await req.json())?.question; } catch { return json(400, { error: 'Please send a question.' }); }
  if (typeof typed !== 'string' || typed.trim().length < 5) return json(400, { error: 'Please type a question first.' });
  if (typed.length > 300) return json(400, { error: 'Please keep it under 300 characters.' });
  if (!/\d/.test(typed)) return json(400, { error: 'This needs a question with numbers in it.' });
  const question = typed.trim();

  let last = 'The AI did not answer in time. Please try again.';
  const end = Date.now() + 25_000;
  for (const model of [...MODELS, MODELS[0]!]) {
    if (Date.now() > end - 3_000) break;
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model.trim()}:generateContent`, {
        method: 'POST', signal: AbortSignal.timeout(Math.min(14_000, end - Date.now())),
        headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: PROMPT }] },
          contents: [{ role: 'user', parts: [{ text: `<question>\n${question}\n</question>` }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.2, maxOutputTokens: 3000 },
        }),
      });
      if (!r.ok) { console.error('gemini', model, r.status); continue; }
      const out = await r.json() as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
      const text = out.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
      const read = accept(JSON.parse(text), question);
      return json(200, { ...read, model });
    } catch (e) {
      if (e instanceof NotReadable) last = e.message;
      else console.error('gemini', model, (e as Error).name);
    }
  }
  return json(422, { error: last });
}
