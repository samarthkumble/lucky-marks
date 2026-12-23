import { useEffect, useMemo, useRef, useState } from 'react';
import saved from '../data/saved-readings.json';
import { Answer } from './Answer.js';
import { accept, type Reading } from './engine/ai.js';
import { check, cover, fill, original, repair, trap, type Method } from './engine/check.js';
import { working } from './engine/words.js';
import { Corrected, Cross, Loop, Tick } from './Pen.js';

export const EXAMPLES = saved.map((s) => s.typed);
const calm = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
type Shown = Reading & { savedOn?: string };

type Line = { m: Method; out?: string; also: string[] };
/** Two guesses that always give the same answer are one method with two names, not a mistake by the AI. */
const twin = (reason: string) => /^does the same as "(.+)"$/.exec(reason)?.[1];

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
      ...q.methods.filter((m) => m.source === 'ai').map((m) => ({ m, also: r.rejected.filter((x) => twin(x.reason) === m.name).map((x) => x.method.name) })),
      ...r.rejected.filter((x) => !q.methods.some((m) => m.source === 'ai' && m.name === twin(x.reason))).map((x) => ({ m: x.method, out: x.reason, also: [] })),
      ...report.outcomes.filter((o) => o.method.source === 'code' && o.lucky).map((o) => ({ m: o.method, also: [] })),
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
  const one = view?.fixed.length === 1 ? view.fixed[0]! : null;
  const after = view && one ? check(view.q, one) : null;
  const lucky = view?.report.outcomes.filter((o) => o.lucky) ?? [];
  return (
    <section className="live" id="live">
      <h2>Every test checks the student. This one checks the question.</h2>
      <p className="lead">AI guesses what a child might do wrong. Code tries every guess and marks it. Pick a question, or type your own.</p>
      <div className="egs">{EXAMPLES.map((e) => <button key={e} disabled={!!busy} aria-pressed={(busy || r?.question && fill(r.question.text, original(r.question))) === e} onClick={() => void test(e)}>{e}</button>)}</div>
      <form onSubmit={(e) => { e.preventDefault(); if (!busy && typed.trim().length > 4) void test(typed.trim()); }}>
        <label htmlFor="mine" className="sr">Your own maths question, with numbers in it</label>
        <input id="mine" maxLength={300} value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Or type your own, with numbers in it" />
        <button className="go" disabled={!!busy || typed.trim().length < 5}>Test question</button>
      </form>
      <p className="fine">Your question goes to Google Gemini to be read. Please leave out names and anything private.</p>
      {error && <p className="error" role="alert">{error}</p>}
      {busy && <div className="trial" role="status"><p className="asked">{busy}</p><p className="wait"><span />AI is reading it. This usually takes about five seconds.</p></div>}

      {view && r && <div className="trial" ref={top}>
        {r.savedOn && <p className="tag">The AI could not answer just now, so this is a real reading we saved on {r.savedOn}. The code below still runs live.</p>}
        <p className="asked"><Corrected q={view.q} n={home} /></p>
        <h3>AI guesses the mistakes. Code marks them.</h3>
        <ul className="guesses">
          {view.lines.map(({ m, out, also }, i) => {
            const shown = step > i, marked = step > k + i, o = view.report.outcomes.find((x) => x.method.id === m.id);
            const code = m.source === 'code';
            if (!shown || (code && !marked)) return null;
            return (
              <li key={`${m.id}${out ?? ''}`} className={!marked ? '' : out ? 'out' : o?.lucky ? 'lucky' : 'caught'}>
                <p className="what">{m.name}<small>{marked && out ? `Thrown out by code: ${out}` : code ? 'Found by code' : also.length ? `Guessed by AI, also as: ${also.join(', ')}` : 'Guessed by AI'}</small></p>
                <p className="how">{working(m, home)}</p>
                {marked && !out && <p className="got"><b>{o?.lucky && <Loop />}<Answer v={o?.answer ?? null} q={view.q} n={home} /></b>{o?.lucky ? <Tick v={i} label="Full marks" /> : <Cross v={i} label="Caught" />}</p>}
                {marked && o?.lucky && !out && <p className="says-pen">Same answer. Wrong method.</p>}
              </li>
            );
          })}
        </ul>
        {step > 2 * k && <p className="second">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 7h11v14H8zM5 17V3h11" /></svg>
          <span><b>Right answer: <Answer v={view.report.answer} q={view.q} n={home} />.</b> {r.twice ? <>A second reading, made without seeing the first, gives the same answer{r.second ? <> on {r.second.versions} versions of this question with other numbers</> : ' on other numbers too'}.</> : 'The AI could not read it a second time just now, so please check this answer yourself.'}</span>
        </p>}
        {step > 2 * k + 1 && <div className="repair" role="status">
          {view.report.lucky > 0 ? <>
            <h3>{view.fixed.length > 1 ? `One question cannot catch them all. ${view.fixed.length} together can.` : 'Now the red pen marks the question'}</h3>
            {view.fixed.map((n, i) => <p className="asked" key={i}><Corrected q={view.q} n={n} /></p>)}
            {after && <table className="ba">
              <thead><tr><td /><th scope="col">Before</th><th scope="col">After</th></tr></thead>
              <tbody>
                <tr><th scope="row">Right answer</th><td><Answer v={view.report.answer} q={view.q} n={home} /></td><td><Answer v={after.answer} q={view.q} n={one!} /></td></tr>
                {lucky.slice(0, 3).map((o) => <tr key={o.method.id} className="was"><th scope="row">{o.method.name}</th><td><Answer v={o.answer} q={view.q} n={home} /></td><td><Answer v={after.outcomes.find((x) => x.method.id === o.method.id)!.answer} q={view.q} n={one!} /></td></tr>)}
              </tbody>
            </table>}
            <p className="now-fair">{view.fixed.length > 1 ? 'Together they are fair.' : 'Now the mistake shows.'}</p>
            <p>{view.fixed.length > 1 ? <>Each of the {view.report.outcomes.length} wrong methods we tried now loses a mark on one of them</> : <>None of the {view.report.outcomes.length} wrong methods we tried gets full marks any more</>}: the ones AI guessed, and {view.sums} simple sums that code tried by itself.</p>
          </> : <>
            <h3>This question is fair</h3>
            <p>None of the {view.report.outcomes.length} wrong methods we tried gets full marks.{view.danger && <> With this change, one would:</>}</p>
            {view.danger && <p className="asked"><Corrected q={view.q} n={view.danger.numbers} /></p>}
          </>}
          <button className="go" onClick={() => play(r)}>Try the numbers yourself</button>
        </div>}
      </div>}
    </section>
  );
}
