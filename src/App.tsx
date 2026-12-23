import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { check, cover, distance, fill, nudge, original, pretty, repair, trap, type Fix, type Method, type Numbers, type Question, type Rejected } from './engine/check.js';
import type { Verdict } from './engine/plain.js';
import { READY } from './engine/library.js';
import { Rat } from './engine/rational.js';
import type { Value } from './engine/lang.js';
import audit from '../data/hcf-audit.json';
import { Opening } from './Opening.js';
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
      <h3>{m.name}</h3>{m.source === 'code' && <p className="tag">Found by code</p>}{m.source === 'ai' && <p className="tag">Written by AI</p>}
      <div className={f ? 'work across' : 'work'}>{f ? <Crossed a={n.a!} b={n.b!} /> : <span className="how">{fill(m.working, n)}</span>}<span className="ans">{f && '= '}<Answer {...{ v, q, n }} /></span></div>
      <Mark ok={lucky} />
      <p className="verdict">{lucky ? 'Full marks' : v === null ? 'Gets stuck' : 'Caught'}</p>
    </li>
  );
}

const say = (k: number) => ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'][k] ?? String(k);
const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
const low = (s: string) => s[0]!.toLowerCase() + s.slice(1);
const equal = (a: Numbers, b: Numbers) => Object.keys(a).every((k) => a[k] === b[k]);

type Shown = { by: 'us'; sets: Numbers[]; fix?: Fix } | { by: 'ai'; numbers: Numbers; verdict: Verdict; model: string } | { by: 'trap' };

export function App() {
  const [open, setOpen] = useState('hcf');
  const [own, setOwn] = useState<{ question: Question; rejected: Rejected[]; twice?: boolean } | null>(null);
  const ready = READY.find((r) => r.id === open);
  const q = open === 'own' && own ? own.question : (ready ?? READY[0]!).question;
  const [n, setN] = useState<Numbers>(() => original(q));
  const [shown, setShown] = useState<Shown | null>(null);
  const [keep, setKeep] = useState({ answer: false, digits: false });
  const home = useMemo(() => original(q), [q]);
  const report = useMemo(() => check(q, n), [q, n]);
  const smallest = useMemo(() => repair(q), [q]);
  const winnable = smallest?.report.lucky === 0, startLucky = useMemo(() => check(q, home).lucky, [q, home]);
  const atHome = useMemo(() => new Set(check(q, home).outcomes.filter((o) => o.lucky).map((o) => o.method.id)), [q, home]);
  const sums = q.methods.filter((m) => m.source === 'code').length;
  const moved = !equal(n, home);
  const show = (id: string, question: Question) => { setOpen(id); setN(original(question)); setShown(null); setAi({ busy: false }); };
  const change = useCallback((x: Numbers) => { setN(x); setShown(null); }, []);

  const [typed, setTyped] = useState('');
  const [state, setState] = useState<{ busy: boolean; error?: string }>({ busy: false });
  const [ai, setAi] = useState<{ busy: boolean; error?: string }>({ busy: false });
  async function send<T>(path: string, body: unknown): Promise<T> {
    const r = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
    if (!r) throw new Error('We could not reach the AI. Check your connection. The ready questions still work.');
    const d = await r.json().catch(() => ({ error: 'The AI did not answer. The ready questions still work.' }));
    if (!r.ok) throw new Error(d.error);
    return d as T;
  }
  async function ask() {
    setState({ busy: true });
    try {
      const d = await send<{ question: Question; rejected: Rejected[]; twice?: boolean }>('/api/question', { question: typed });
      setOwn(d); show('own', d.question); setState({ busy: false });
      document.getElementById('page')?.scrollIntoView({ block: 'start' });
    } catch (e) { setState({ busy: false, error: (e as Error).message }); }
  }
  async function plain() {
    setAi({ busy: true }); setN(home); setShown(null);
    const at = open;
    try {
      const d = await send<{ numbers: Numbers; verdict: Verdict; model: string }>('/api/plain', { id: at, numbers: home, told: false });
      if (d.verdict.kind !== 'broken') setN(d.numbers);
      setShown({ by: 'ai', ...d }); setAi({ busy: false });
    } catch (e) { setAi({ busy: false, error: (e as Error).message }); }
  }
  function fix() {
    const f = keep.answer || keep.digits ? repair(q, keep) : smallest;
    if (f && f.report.lucky === 0) { setN(f.numbers); setShown({ by: 'us', sets: [f.numbers], fix: f }); return; }
    if (winnable) { setN(home); setShown({ by: 'us', sets: [] }); return; }
    const c = cover(q);
    if (c.sets.length) { setN(c.sets[0]!); setShown({ by: 'us', sets: c.sets }); }
  }
  function danger() { const t = trap(q); if (t) { setN(t.numbers); setShown({ by: 'trap' }); } }
  const status = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (shown) status.current?.focus({ preventScroll: true }); }, [shown]);

  const through = report.outcomes.filter((o) => o.lucky).map((o) => low(o.method.name));
  const byHand = moved && !shown;
  const movedCount = q.slots.filter((s) => n[s.name] !== home[s.name]).length;
  const nums = (x: Numbers) => list(q.slots.map((s) => x[s.name]!));
  let note: React.ReactNode = null;
  if (shown?.by === 'us' && shown.fix) {
    const f = shown.fix, was = q.slots.filter((s) => s.value !== f.numbers[s.name]);
    note = <p>{was.length === 1 ? `Changing ${was[0]!.value} to ${f.numbers[was[0]!.name]} is enough.` : `${say(was.length)} numbers have to change: ${nums(f.numbers)}.`} The right answer is now <Answer v={report.answer} {...{ q, n }} />.{f.proved && ` Code tried ${f.tried.toLocaleString('en')} other versions. No smaller change catches every method and keeps the answer simple.`}</p>;
  } else if (shown?.by === 'us' && shown.sets.length > 1) {
    note = <><p>No single version of this question can catch all of these. {say(shown.sets.length)} together can:</p>
      <div className="set">{shown.sets.map((x, i) => <button key={i} aria-pressed={equal(x, n)} onClick={() => setN(x)}>{fill(q.text, x)}</button>)}</div></>;
  } else if (shown?.by === 'us') note = <p>There is no fix that keeps {keep.answer ? 'the same answer' : 'the number of digits'}. Untick it and try again.</p>;
  else if (shown?.by === 'ai') {
    const v = shown.verdict;
    note = <p>{v.kind === 'fixed' ? `Plain AI chose ${nums(shown.numbers)}, and it worked this time. It cannot know that by itself: code had to check.`
      : v.kind === 'leaks' ? `Plain AI chose ${nums(shown.numbers)}. Code marked its work: ${list(v.methods.map((m) => `"${low(m.name)}"`))} still ${v.methods.length === 1 ? 'gets' : 'get'} full marks.`
      : `Plain AI chose ${nums(shown.numbers)}, but ${v.why}.`}</p>;
  } else if (shown?.by === 'trap') note = <p>Your numbers were fine. These are the nearest ones that would let a wrong method through.</p>;
  else if (byHand && !report.lucky && winnable && startLucky > 0) {
    const same = Math.abs(distance(q, n) - distance(q, smallest!.numbers)) < 1e-9 && movedCount === smallest!.changed;
    note = <p>You fixed it. {same ? (smallest!.proved ? 'And no smaller change works: code has checked them all.' : 'It is as small as the best one we know.') : <>There is a smaller change: {nums(smallest!.numbers)}. <button className="link" onClick={fix}>Show it</button></>}</p>;
  } else if (byHand && report.lucky) note = <p>Still getting through: {list(through)}.</p>;
  else if (!moved && report.lucky && winnable) note = <p><b>Your turn.</b> Drag one blue number until every red tick is gone.</p>;
  else if (!moved && report.lucky) note = <p>Drag the blue numbers. This one is harder than it looks.</p>;

  return (
    <>
      <header>
        <a className="brand" href="#top"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 27c4 4 7 8 10 13C22 25 31 13 43 5" /></svg>Lucky Marks</a>
        <nav><a href="#fix">Fix a question</a><a href="#own">Try yours</a><a href="#how">How it works</a></nav>
      </header>
      <main id="top">
        <Opening />

        <section className="turn" id="fix">
          <h2>Every test checks the student. This one checks the question.</h2>
          <div className="pick" role="group" aria-label="Choose a question">
            {own && <button aria-pressed={open === 'own'} onClick={() => show('own', own.question)}>Your question</button>}
            {READY.map((r) => <button key={r.id} aria-pressed={open === r.id} onClick={() => show(r.id, r.question)}>{r.title}</button>)}
          </div>
          <div className="page" id="page">
            <Asked {...{ q, n }} set={change} />
            <p className="right">Right answer: <b><Answer v={report.answer} {...{ q, n }} /></b></p>
            <p ref={status} tabIndex={-1} className={report.lucky ? 'count bad' : 'count good'} aria-live="polite">
              {report.lucky ? `${say(report.lucky)} wrong ${report.lucky === 1 ? 'method gets' : 'methods get'} full marks` : `All ${report.outcomes.length} wrong methods we tried are caught`}
            </p>
            {note && <div className="note">{note}</div>}
            <div className="bar">
              {startLucky > 0 && <button className="go" onClick={fix}>{winnable ? 'Show the smallest fix' : 'Fix it with more than one question'}</button>}
              {startLucky === 0 && open === 'own' && <button className="go" onClick={danger}>Show numbers that would fail</button>}
              {ready && winnable && <button onClick={() => void plain()} disabled={ai.busy}>{ai.busy ? 'Plain AI is thinking' : 'Let plain AI try'}</button>}
              {moved && <button className="plain" onClick={() => { setN(home); setShown(null); }}>Start again</button>}
            </div>
            {winnable && startLucky > 0 && <fieldset className="keep"><legend>When we fix it, keep</legend>
              {report.answer instanceof Rat && <label><input type="checkbox" checked={keep.answer} onChange={(e) => setKeep({ ...keep, answer: e.target.checked })} />the same answer</label>}
              <label><input type="checkbox" checked={keep.digits} onChange={(e) => setKeep({ ...keep, digits: e.target.checked })} />the number of digits</label>
            </fieldset>}
            {ai.error && <p className="error" role="alert">{ai.error}</p>}
            <ul className="slips">{report.outcomes.filter((o) => o.method.source !== 'code' || o.lucky || atHome.has(o.method.id)).map((o) => <Slip key={o.method.id} m={o.method} {...{ q, n }} v={o.answer} lucky={o.lucky} />)}</ul>
            {open === 'own' && own && <div className="who">
              <p>AI read your question and wrote {q.methods.length - sums} wrong methods.{sums > 0 && ` Code then tried ${sums} one-step sums with the same numbers. One appears here only if it gets full marks.`} Check that they match mistakes you have seen.</p>
              <p>{own.twice ? 'The right answer was read twice, separately, and both readings agree on other numbers too.' : 'The right answer was read only once, because the AI was busy. Please check it yourself.'}</p>
              {own.rejected.length > 0 && <><p><b>Thrown out by code:</b></p><ul>{own.rejected.map((r, i) => <li key={i}>{r.method.name}: {r.reason}</li>)}</ul></>}
            </div>}
          </div>
        </section>

        <section className="own" id="own">
          <h2>Try your own question</h2>
          <form onSubmit={(e) => { e.preventDefault(); if (!state.busy) void ask(); }}>
            <label htmlFor="mine">Type a maths question with numbers in it</label>
            <textarea id="mine" rows={2} maxLength={300} value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Work out 3/4 of 16." />
            <button className="go" disabled={state.busy || typed.trim().length < 5}>{state.busy ? 'Reading it' : 'Test this question'}</button>
          </form>
          {state.error && <p className="error" role="alert">{state.error}</p>}
          <p className="fine">Your question goes to Google Gemini to be read. Please leave out names and anything private.</p>
        </section>

        <Worksheet />

        <section className="sure" id="sure">
          <h2>Is 45 out of 64 just luck?</h2>
          <p>No. We gave the same shortcut random numbers of about the same size, and it passed about {Math.round(100 * audit.chance.allQuestions)}% of the time. On the real questions it passed {Math.round(100 * audit.subtractGetsFullMarks / audit.questions)}%. Subtracting works whenever the gap between two numbers goes into both of them, and the numbers people choose for these questions do that more often than chance.</p>
          <p>Some of the 64 use the same pair of numbers. Counting each pair once, it is {audit.distinctPairsSubtract} of {audit.distinctPairs}, or {Math.round(100 * audit.distinctPairsSubtract / audit.distinctPairs)}%, against {Math.round(100 * audit.chance.distinctPairs)}%.</p>
          <p>The questions come from ASDiv, a public research set built from school sites such as IXL and Khan Academy. We publish the numbers and not the wording.</p>
        </section>

        <section className="how" id="how">
          <h2>How it works</h2>
          <ol>
            <li><b>AI reads.</b> For your own question, Gemini finds the numbers and writes the right method and some wrong ones as short sums. If it changes your wording, we stop. Then a second, separate reading must give the same right answers. If the AI is too busy to read twice, the page says so.</li>
            <li><b>Code decides.</b> Every method runs with exact fractions. Methods that break, repeat another, or are secretly right are thrown out. Code also tries every one-step sum with your numbers, in case the AI missed one.</li>
            <li><b>Code searches.</b> It tries every way to change one number, then two, and stops at the nearest version that catches every method.</li>
            <li><b>A second program checks.</b> It was written separately and must agree on 10,000 random questions each time the code changes.</li>
          </ol>
          <h3>What it cannot do</h3>
          <p>"Caught" means caught among the wrong methods we tried. Children invent others. It does not predict how many students use each one, no teacher has tested it yet, and it only works for questions answered from their numbers. It never sees or marks a student.</p>
          <p>Researchers have asked question writers to make this check by hand (<a href="https://arxiv.org/abs/2605.23925">Catching the Correct Answer Trap</a>), and others have written wrong methods as code (<a href="https://arxiv.org/abs/2601.03217">MalruleLib</a>). Lucky Marks brings the two together and repairs the question.</p>
        </section>
      </main>
      <footer>Made by Samarth Kumble for SLAY HACKS 2026, with help from Claude. <a href="https://github.com/samarthkumble/lucky-marks">Code</a></footer>
    </>
  );
}
