import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { check, cover, fill, nudge, original, pretty, repair, type Method, type Numbers, type Question, type Rejected } from './engine/check.js';
import { READY } from './engine/library.js';
import { Rat } from './engine/rational.js';
import type { Value } from './engine/lang.js';
import audit from '../data/hcf-audit.json';
import { Worksheet } from './Worksheet.js';

const PAIR = /\{(\w)\}\/\{(\w)\}/g;
const decimal = (q: Question) => q.slots.some((s) => s.value.includes('.'));

export function Answer({ v, q, n }: { v: Value | null; q: Question; n: Numbers }) {
  if (v === null) return <>gets stuck</>;
  if (v instanceof Rat) return <Num r={v} dec={decimal(q)} />;
  if (v === 'equal') return <>the same</>;
  const side = v === 'left' ? 0 : 1, f = [...q.text.matchAll(PAIR)][side];
  if (f) return <Frac a={n[f[1]!]!} b={n[f[2]!]!} />;
  return <>{n[q.slots[side]?.name ?? ''] ?? v}</>;
}
const Num = ({ r, dec }: { r: Rat; dec: boolean }) => { const t = pretty(r, dec), [a, b] = t.split('/'); return b ? <Frac a={a!} b={b} /> : <>{t}</>; };
export const Frac = ({ a, b }: { a: string; b: string }) => <span className="frac" role="img" aria-label={`${a} over ${b}`}><span>{a}</span><span>{b}</span></span>;

function Slot({ q, n, name, set }: { q: Question; n: Numbers; name: string; set: (n: Numbers) => void }) {
  const live = useRef(n); live.current = n;
  const drag = useRef<{ x: number; left: number } | null>(null);
  const step = (d: 1 | -1) => { const next = nudge(q, live.current, name, d); live.current = next; set(next); };
  const s = q.slots.find((x) => x.name === name)!;
  return (
    <span className="slot" role="spinbutton" tabIndex={0} aria-label={`Number ${name}. Drag or use the arrow keys`} aria-valuenow={+n[name]!} aria-valuemin={+s.min} aria-valuemax={+s.max}
      onKeyDown={(e) => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); step(d as 1 | -1); } }}
      onPointerDown={(e) => { drag.current = { x: e.clientX, left: 0 }; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => { const g = drag.current; if (!g) return; g.left += e.clientX - g.x; g.x = e.clientX; while (Math.abs(g.left) >= 14) { step(g.left > 0 ? 1 : -1); g.left -= Math.sign(g.left) * 14; } }}
      onPointerUp={() => (drag.current = null)} onPointerCancel={() => (drag.current = null)}>
      {n[name]}
    </span>
  );
}

function Asked({ q, n, set }: { q: Question; n: Numbers; set: (n: Numbers) => void }) {
  const parts = q.text.split(/(\{\w\}\/\{\w\}|\{\w\})/g);
  return <p className="asked">{parts.map((p, i) => {
    const f = /^\{(\w)\}\/\{(\w)\}$/.exec(p), one = /^\{(\w)\}$/.exec(p);
    if (f) return <span className="frac big" key={i}><Slot {...{ q, n, set }} name={f[1]!} /><Slot {...{ q, n, set }} name={f[2]!} /></span>;
    return one ? <Slot key={i} {...{ q, n, set }} name={one[1]!} /> : <span key={i}>{p}</span>;
  })}</p>;
}

/** 16/64 with the shared digit crossed out, the way a child would write it. */
function Crossed({ a, b }: { a: string; b: string }) {
  const c = [...a].find((x) => b.includes(x));
  const put = (t: string) => { let hit = false; return [...t].map((x, i) => (x === c && !hit ? ((hit = true), <s key={i}>{x}</s>) : <span key={i}>{x}</span>)); };
  return <span className="frac"><span>{put(a)}</span><span>{put(b)}</span></span>;
}

const Mark = ({ ok }: { ok: boolean }) => (
  <svg className={ok ? 'mark tick' : 'mark cross'} viewBox="0 0 48 48" role="img" aria-label={ok ? 'Marked right' : 'Marked wrong'} key={String(ok)}>
    {ok ? <path d="M6 27c4 4 7 8 10 13C22 25 31 13 43 5" /> : <><path d="M9 8c9 9 19 20 30 32" /><path d="M38 7C28 18 19 28 8 41" /></>}
  </svg>
);

function Slip({ m, q, n, v, lucky }: { m: Method; q: Question; n: Numbers; v: Value | null; lucky: boolean }) {
  const f = m.code === 'cancel(a, b)' && v !== null;
  return (
    <li className={lucky ? 'slip lucky' : 'slip'}>
      <h3>{m.name}</h3>
      <div className={f ? 'work across' : 'work'}>{f ? <Crossed a={n.a!} b={n.b!} /> : <span className="how">{fill(m.working, n)}</span>}<span className="ans">{f && '= '}<Answer {...{ v, q, n }} /></span></div>
      <Mark ok={lucky} />
      <p className="verdict">{lucky ? 'Full marks' : v === null ? 'Gets stuck' : 'Caught'}</p>
    </li>
  );
}

const say = (k: number) => ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'][k] ?? String(k);

export function App() {
  const [open, setOpen] = useState('cancel');
  const [own, setOwn] = useState<{ question: Question; rejected: Rejected[] } | null>(null);
  const ready = READY.find((r) => r.id === open);
  const q = open === 'own' && own ? own.question : (ready ?? READY[0]!).question;
  const [n, setN] = useState<Numbers>(() => original(q));
  const [fixed, setFixed] = useState<Numbers[] | null>(null);
  const report = useMemo(() => check(q, n), [q, n]);
  const show = (id: string, question: Question) => { setOpen(id); setN(original(question)); setFixed(null); };
  const change = useCallback((x: Numbers) => { setN(x); setFixed(null); }, []);

  const [typed, setTyped] = useState('');
  const [state, setState] = useState<{ busy: boolean; error?: string }>({ busy: false });
  async function ask() {
    setState({ busy: true });
    try {
      const r = await fetch('/api/question', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ question: typed }) });
      const d = await r.json().catch(() => ({ error: 'The question reader did not answer. The ready questions still work.' }));
      if (!r.ok) return setState({ busy: false, error: d.error });
      setOwn(d); show('own', d.question); setState({ busy: false });
      document.getElementById('page')?.scrollIntoView({ block: 'start' });
    } catch { setState({ busy: false, error: 'We could not reach the question reader. Check your connection.' }); }
  }

  function fix() {
    const f = repair(q);
    if (f && f.report.lucky === 0) { setFixed([f.numbers]); setN(f.numbers); return; }
    const c = cover(q);
    if (c.sets.length) { setFixed(c.sets); setN(c.sets[0]!); }
  }
  const status = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (fixed) status.current?.focus({ preventScroll: true }); }, [fixed]);
  const changed = fixed && q.slots.filter((s) => s.value !== n[s.name]);

  return (
    <>
      <header>
        <a className="brand" href="#top"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 27c4 4 7 8 10 13C22 25 31 13 43 5" /></svg>Lucky Marks</a>
        <nav><a href="#sheet">Whole worksheet</a><a href="#real">Real questions</a><a href="#how">How it works</a></nav>
      </header>
      <main id="top">
        <section className="intro">
          <h1>Every test checks the student. This one checks the question.</h1>
          <p>Some questions give full marks for a wrong method. Pick one, drag its numbers, and watch who gets through.</p>
        </section>

        <div className="pick" role="group" aria-label="Choose a question">
          {READY.map((r) => <button key={r.id} aria-pressed={open === r.id} onClick={() => show(r.id, r.question)}>{r.title}</button>)}
          {own && <button aria-pressed={open === 'own'} onClick={() => show('own', own.question)}>Your question</button>}
        </div>

        <section className="page" id="page" aria-label="The question">
          <Asked {...{ q, n }} set={change} />
          <p className="right">Right answer: <b><Answer v={report.answer} {...{ q, n }} /></b></p>
          <div className="bar">
            <p ref={status} tabIndex={-1} className={report.lucky ? 'count bad' : 'count good'} aria-live="polite">
              {report.lucky ? `${say(report.lucky)} wrong ${report.lucky === 1 ? 'method gets' : 'methods get'} full marks` : `All ${report.outcomes.length} wrong methods we tried are caught`}
            </p>
            {report.lucky > 0 && !fixed && <button className="go" onClick={fix}>Fix the numbers</button>}
            {(fixed || JSON.stringify(n) !== JSON.stringify(original(q))) && <button className="plain" onClick={() => { setN(original(q)); setFixed(null); }}>Back to the original</button>}
          </div>
          {fixed?.length === 1 && changed && <p className="note">{changed.length === 1 ? `Changing ${changed[0]!.value} to ${n[changed[0]!.name]} is enough.` : 'These are the nearest numbers that work.'} The right answer is now <Answer v={report.answer} {...{ q, n }} />.</p>}
          {fixed && fixed.length > 1 && (
            <div className="note"><p>No single question can catch all of these. {say(fixed.length)} together can:</p>
              <div className="set">{fixed.map((x, i) => <button key={i} aria-pressed={JSON.stringify(x) === JSON.stringify(n)} onClick={() => setN(x)}>{fill(q.text, x)}</button>)}</div>
            </div>
          )}
          <ul className="slips">{report.outcomes.map((o) => <Slip key={o.method.id} m={o.method} {...{ q, n }} v={o.answer} lucky={o.lucky} />)}</ul>
          {open === 'own' && own && <p className="fine">The AI read your question and wrote these wrong methods. Code ran each one{own.rejected.length ? ` and threw out ${own.rejected.length}: ${own.rejected.map((r) => `"${r.method.name}" ${r.reason}`).join('; ')}` : ''}. Check that they match mistakes you have seen.</p>}
        </section>

        <section className="own">
          <h2>Try your own question</h2>
          <form onSubmit={(e) => { e.preventDefault(); if (!state.busy) void ask(); }}>
            <label htmlFor="mine">Type a maths question with numbers in it</label>
            <textarea id="mine" rows={2} maxLength={300} value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="What is the average of 4, 6 and 8?" />
            <button className="go" disabled={state.busy || typed.trim().length < 5}>{state.busy ? 'Reading it' : 'Test this question'}</button>
          </form>
          {state.error && <p className="error" role="alert">{state.error}</p>}
          <p className="fine">Your question goes to Google Gemini to be read. Please leave out names and anything private.</p>
        </section>

        <Worksheet />

        <section className="real" id="real">
          <h2>In {audit.subtractGetsFullMarks} of {audit.questions} real questions, subtracting is enough</h2>
          <p>We took every "highest common factor" question in ASDiv, a public research set of school questions from sites such as IXL and Khan Academy. Each square is one question. A red tick means a child who only subtracts gets full marks.</p>
          <ol className="grid">{audit.rows.map((r) => { const ok = r.lucky.includes('subtract'); return <li key={r.id} className={ok ? 'yes' : ''} title={`${r.a} and ${r.b}, answer ${r.answer}`}><span>{r.a}</span><span>{r.b}</span>{ok && <svg viewBox="0 0 48 48" aria-label="subtracting works"><path d="M6 27c4 4 7 8 10 13C22 25 31 13 43 5" /></svg>}</li>; })}</ol>
          <p>That is {Math.round(100 * audit.subtractGetsFullMarks / audit.questions)}%. With random numbers of about the same size it would be about {Math.round(100 * audit.chance.allQuestions)}%. Friendly numbers are often close together, and that is what lets the shortcut through. Some questions repeat: counting each pair of numbers once, it is {audit.distinctPairsSubtract} of {audit.distinctPairs}, against {Math.round(100 * audit.chance.distinctPairs)}%.</p>
        </section>

        <section className="how" id="how">
          <h2>How it works</h2>
          <ol>
            <li><b>AI reads.</b> For your own question, Gemini finds the numbers and writes the right method and some wrong ones as short sums. It may not change your wording.</li>
            <li><b>Code decides.</b> Every method runs with exact fractions. Methods that break, repeat another, or are secretly right are thrown out.</li>
            <li><b>Code searches.</b> It tries thousands of nearby numbers and picks the smallest change that catches every method, while keeping the answer simple.</li>
          </ol>
          <h3>What it cannot do</h3>
          <p>"Caught" means caught among the wrong methods we tried. Children invent others. It does not predict how many students make each mistake, and it never sees or marks a student.</p>
          <p>Researchers have asked question writers to make this check by hand (<a href="https://arxiv.org/abs/2605.23925">Catching the Correct Answer Trap</a>), and others have written wrong methods as code (<a href="https://arxiv.org/abs/2601.03217">MalruleLib</a>). Lucky Marks puts the two together and repairs the question.</p>
        </section>
      </main>
      <footer>Made by Samarth Kumble for SLAY HACKS 2026, with help from Claude.</footer>
    </>
  );
}
