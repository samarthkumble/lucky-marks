/** One place that talks to Gemini: tries each model in turn, waits a little between tries, and never logs what was asked. */
const MODELS = (process.env.GEMINI_MODELS || 'gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-3.5-flash').split(',').map((m) => m.trim());

export const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

const hits = new Map<string, { n: number; at: number }>();
/** At most `max` calls a minute from one address. Kept in memory, so it is a speed bump and not a wall. */
export function tooFast(req: Request, max = 10): boolean {
  const who = req.headers.get('x-forwarded-for')?.split(',')[0] ?? 'x', h = hits.get(who);
  if (h && Date.now() - h.at < 60_000) return ++h.n > max;
  if (hits.size > 5000) hits.clear();
  hits.set(who, { n: 1, at: Date.now() });
  return false;
}

export class Busy extends Error {}
/**
 * Asks until `read` accepts an answer. `read` throws when the answer fails our checks, and the next model gets a turn.
 * The last error is passed on, so the person sees why it failed.
 */
export async function askGemini<T>(system: string, user: string, read: (reply: unknown) => T, budget = 25_000): Promise<{ value: T; model: string; tries: number }> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Busy('Reading new questions is switched off right now. The ready questions still work.');
  const end = Date.now() + budget;
  let last: Error = new Busy('The AI is busy. Please try again in a minute. The ready questions still work.'), tries = 0;
  for (const model of [...MODELS, MODELS[0]!]) {
    if (end - Date.now() < 3_000) break;
    if (tries) await new Promise((r) => setTimeout(r, 250 + Math.random() * 500));
    tries++;
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST', signal: AbortSignal.timeout(Math.min(14_000, end - Date.now())),
        headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: 'user', parts: [{ text: user }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.2, maxOutputTokens: 3000 },
        }),
      });
      if (!r.ok) { console.error('gemini', model, r.status); continue; }
      const out = await r.json() as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
      const text = out.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
      return { value: read(JSON.parse(text)), model, tries };
    } catch (e) {
      if ((e as Error).name === 'NotReadable') last = e as Error;
      else console.error('gemini', model, (e as Error).name);
    }
  }
  throw last;
}
