import { useEffect, useMemo, useRef, useState } from 'react';
import saved from '../data/saved-readings.json';
import { Answer } from './Answer.js';
import { accept, type Reading } from './engine/ai.js';
import { check, cover, original, repair, trap, type Method, type Numbers, type Question } from './engine/check.js';
import { working } from './engine/words.js';

export const EXAMPLES = saved.map((s) => s.typed);
const calm = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
type Shown = Reading & { savedOn?: string };

/** The question with its numbers marked, and any number that changed marked differently. */
function Filled({ q, n }: { q: Question; n: Numbers }) {
  const home = original(q);
  return <>{q.text.split(/(\{\w\})/g).map((p, i) => { const k = /^\{(\w)\}$/.exec(p)?.[1]; return k ? <mark key={i} className={n[k] === home[k] ? '' : 'new'}>{n[k]}</mark> : p; })}</>;
}
const Tick = () => <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 27c4 4 7 8 10 13C22 25 31 13 43 5" /></svg>;
const Cross = () => <svg viewBox="0 0 48 48" aria-hidden="true" className="no"><path d="M9 8c9 9 19 20 30 32M38 7C28 18 19 28 8 41" /></svg>;

type Line = { m: Method; out?: string };

export function Live({ play }: { play: (r: Reading) => void }) {
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [r, setR] = useState<Shown | null>(null);
  const [step, setStep] = useState(0);
  const top = useRef<HTMLDivElement>(null);

  async function test(text: string) {
    setBusy(text); setError(''); setR(null); setStep(0);
    const back = saved.find((s) => s.typed === text);
    let got: Shown | null = null, why = 'We could not reach the AI. Check your connection.';
    try {
      const res = await fetch('/api/question', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ question: text }) });
      const d = await res.json();
      if (res.ok) got = d as Reading; else why = d.error;
    } catch { /* the message above is enough */ }
    // If the AI is busy, an example falls back to a reading we saved earlier, and says so.
    if (!got && back) got = { ...accept(back.raw, back.typed), model: back.model, twice: true, second: back.second, savedOn: back.when };
    if (got) setR(got); else setError(why);
    setBusy('');
  }

  const view = useMemo(() => {
    if (!r) return null;
    const q = r.question, home = original(q), report = check(q, home);
    const lines: Line[] = [
      ...q.methods.filter((m) => m.source === 'ai').map((m) => ({ m })),
      ...r.rejected.map((x) => ({ m: x.method, out: x.reason })),
      ...report.outcomes.filter((o) => o.method.source === 'code' && o.lucky).map((o) => ({ m: o.method })),
    ];
    const f = report.lucky ? repair(q) : null, fixed = f && f.report.lucky === 0 ? [f.numbers] : report.lucky ? cover(q).sets : [];
    return { q, home, report, lines, fixed, danger: report.lucky ? null : trap(q), sums: q.methods.filter((m) => m.source === 'code').length };
  }, [r]);
  const last = view ? view.lines.length * 2 + 2 : 0;
  useEffect(() => {
    if (!view || step >= last) return;
    if (calm()) { setStep(last); return; }
    const guesses = view.lines.length;
    const t = setTimeout(() => setStep(step + 1), step === 0 ? 500 : step < guesses ? 260 : step < 2 * guesses ? 480 : 1100);
    return () => clearTimeout(t);
  }, [view, step, last]);
  useEffect(() => { if (r && top.current && top.current.getBoundingClientRect().top > innerHeight * 0.6) top.current.scrollIntoView({ block: 'center' }); }, [r]);

  const k = view?.lines.length ?? 0;
  const home = view?.home ?? {};
  return (
    <section className="live" id="live">
      <h2>Every test checks the student. This one checks the question.</h2>
      <p>AI guesses what a child might do wrong. Code tries every guess, and marks it. Pick a question, or type your own.</p>
      <div className="egs">{EXAMPLES.map((e) => <button key={e} disabled={!!busy} aria-pressed={busy === e} onClick={() => void test(e)}>{e}</button>)}</div>
      <form onSubmit={(e) => { e.preventDefault(); if (!busy && typed.trim().length > 4) void test(typed.trim()); }}>
        <label htmlFor="mine" className="sr">Your own maths question, with numbers in it</label>
        <input id="mine" maxLength={300} value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Type your own, with numbers in it" />
        <button className="go" disabled={!!busy || typed.trim().length < 5}>Test it</button>
      </form>
      <p className="fine">Your question goes to Google Gemini to be read. Please leave out names and anything private.</p>
      {error && <p className="error" role="alert">{error}</p>}
      {busy && <div className="page reading" role="status"><p className="asked">{busy}</p><p>AI is reading it. This usually takes about five seconds.</p></div>}

      {view && r && <div className="page" ref={top}>
        {r.savedOn && <p className="tag">The AI could not answer just now, so this is a real reading we saved on {r.savedOn}. The code below still runs live.</p>}
        <p className="asked"><Filled q={view.q} n={home} /></p>
        <h3>AI guesses the mistakes. Code marks them.</h3>
        <ul className="guesses">
          {view.lines.map(({ m, out }, i) => {
            const shown = step > i, marked = step > k + i, o = view.report.outcomes.find((x) => x.method.id === m.id);
            const code = m.source === 'code';
            if (!shown || (code && !marked)) return null;
            return (
              <li key={`${m.id}${out ?? ''}`} className={!marked ? '' : out ? 'out' : o?.lucky ? 'lucky' : 'caught'}>
                <p className="who-did">{code ? 'Found by code' : 'Guessed by AI'}</p>
                <p className="what">{m.name}</p>
                <p className="how">{working(m, home)}</p>
                {marked && !out && <p className="got"><b><Answer v={o?.answer ?? null} q={view.q} n={home} /></b>{o?.lucky ? <Tick /> : <Cross />}<span>{o?.lucky ? 'Full marks' : 'Caught'}</span></p>}
                {marked && out && <p className="got">Thrown out by code: {out}</p>}
              </li>
            );
          })}
        </ul>
        {step > 2 * k && <div className="then">
          <h3>Right answer: <Answer v={view.report.answer} q={view.q} n={home} /></h3>
          <p>{r.twice ? <>A second reading, made without seeing the first, gives the same answer{r.second ? <> on {r.second.versions} versions of this question with other numbers</> : ' on other numbers too'}.</> : 'The AI could not read it a second time just now, so please check this answer yourself.'}</p>
        </div>}
        {step > 2 * k + 1 && <div className="then" role="status">
          {view.report.lucky > 0 ? <>
            <h3>{view.fixed.length > 1 ? `One question cannot catch them all. ${view.fixed.length} together can.` : 'Fixed by code'}</h3>
            {view.fixed.map((n, i) => <p className="asked small" key={i}><Filled q={view.q} n={n} /></p>)}
            <p>Now all {view.report.outcomes.length} wrong methods fail: the ones AI guessed, and {view.sums} one-step sums that code tried by itself.</p>
          </> : <>
            <h3>This question is fair</h3>
            <p>None of the {view.report.outcomes.length} wrong methods we tried gets full marks.{view.danger && <> With these numbers one would:</>}</p>
            {view.danger && <p className="asked small"><Filled q={view.q} n={view.danger.numbers} /></p>}
          </>}
          <button className="go" onClick={() => play(r)}>Drag the numbers yourself</button>
        </div>}
      </div>}
    </section>
  );
}
