/** One place that talks to Gemini: tries each model in turn, waits a little between tries, and never logs what was asked. */
const MODELS = (process.env.GEMINI_MODELS || 'gemini-3.1-flash-lite,gemini-3.5-flash-lite,gemini-3.6-flash').split(',').map((m) => m.trim());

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
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function once<T>(key: string, model: string, system: string, user: string, read: (reply: unknown) => T, ms: number): Promise<T> {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST', signal: AbortSignal.timeout(ms),
    headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: user }] }],
      generationConfig: { responseMimeType: 'application/json', temperature: 0.2, maxOutputTokens: 3000 },
    }),
  });
  if (!r.ok) throw new Error(`status ${r.status}`);
  const out = await r.json() as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
  return read(JSON.parse(out.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? ''));
}

/**
 * Asks until `read` accepts an answer. If a model fails, the next one starts at once; if it is only slow, the next one
 * starts after four seconds and the first good answer wins. `read` throws when an answer fails our checks.
 */
export async function askGemini<T>(system: string, user: string, read: (reply: unknown) => T, budget = 22_000): Promise<{ value: T; model: string; tries: number }> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Busy('Reading new questions is switched off right now. The ready questions still work.');
  const end = Date.now() + budget, queue = [...MODELS, ...MODELS.slice(0, 2)];
  let tries = 0, refused: Error | null = null, done: { value: T; model: string; tries: number } | null = null;
  const running = new Set<Promise<void>>();
  while (!done && (running.size || (queue.length && end - Date.now() > 2_500))) {
    if (queue.length && running.size < 3 && end - Date.now() > 2_500) {
      const model = queue.shift()!, mine = ++tries;
      const job: Promise<void> = once(key, model, system, user, read, Math.min(15_000, end - Date.now()))
        .then((value) => { done ??= { value, model, tries: mine }; })
        .catch((e: Error) => { if (e.name === 'NotReadable') refused = e; console.error('gemini', model, e.name, e.message.slice(0, 120)); })
        .finally(() => running.delete(job));
      running.add(job);
    }
    await Promise.race([...running, wait(queue.length ? 4_000 : 1_000)]);
  }
  if (done) return done;
  throw refused ?? new Busy('The AI is busy. Please try again in a minute. The ready questions still work.');
}
