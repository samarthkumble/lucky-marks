import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { check, cover, distance, fill, nudge, original, repair, trap, type Fix, type Method, type Numbers, type Question } from './engine/check.js';
import type { Verdict } from './engine/plain.js';
import { READY } from './engine/library.js';
import { Rat } from './engine/rational.js';
import type { Value } from './engine/lang.js';
import { Answer } from './Answer.js';
import audit from '../data/hcf-audit.json';
import type { Reading } from './engine/ai.js';
import { working } from './engine/words.js';
import { Bank } from './Bank.js';
import { Live } from './Live.js';
import { Opening } from './Opening.js';
import { Cross, Tick } from './Pen.js';
import { Results } from './Results.js';
import { Ruler } from './Ruler.js';
import { Students } from './Students.js';
import { Worksheet } from './Worksheet.js';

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

function Slip({ m, q, n, v, lucky }: { m: Method; q: Question; n: Numbers; v: Value | null; lucky: boolean }) {
  const f = m.code === 'cancel(a, b)' && v !== null;
  return (
    <li className={lucky ? 'slip lucky' : 'slip'}>
      <h3>{m.name}</h3>
      <div className={f ? 'work across' : 'work'}>{f ? <Crossed a={n.a!} b={n.b!} /> : <span className="how">{working(m, n)}</span>}<span className="ans">{f && '= '}<Answer {...{ v, q, n }} /></span></div>
      <p className="verdict">{lucky ? 'Full marks' : v === null ? 'Gets stuck' : 'Caught'}</p>
      <span className="mark" key={String(lucky)}>{lucky ? <Tick label="Marked right" /> : <Cross label="Marked wrong" />}</span>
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
  const [own, setOwn] = useState<Reading | null>(null);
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

  const [ai, setAi] = useState<{ busy: boolean; error?: string }>({ busy: false });
  async function send<T>(path: string, body: unknown): Promise<T> {
    const r = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
    if (!r) throw new Error('We could not reach the AI. Check your connection. The ready questions still work.');
    const d = await r.json().catch(() => ({ error: 'The AI did not answer. The ready questions still work.' }));
    if (!r.ok) throw new Error(d.error);
    return d as T;
  }
  const play = useCallback((r: Reading) => {
    setOwn(r); setOpen('own'); setN(original(r.question)); setShown(null); setAi({ busy: false });
    document.getElementById('page')?.scrollIntoView({ block: 'start' });
  }, []);
  const bench = (id: string) => { show(id, READY.find((r) => r.id === id)!.question); document.getElementById('fix')?.scrollIntoView({ block: 'start' }); };
  // On a phone the topics sit in one long row, so bring the chosen one into sight.
  const topics = useRef<HTMLDivElement>(null);
  useEffect(() => { const row = topics.current, on = row?.querySelector<HTMLElement>('[aria-pressed=true]'); if (row && on) row.scrollLeft = on.offsetLeft - row.offsetLeft - 20; }, [open]);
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
    const nearer = movedCount <= smallest!.changed && distance(q, n) < distance(q, smallest!.numbers) - 1e-9;
    note = <p>You fixed it. {nearer ? 'Yours is even nearer than ours. We passed over it because the answer is less simple.' : same ? (smallest!.proved ? 'No smaller change with a simple answer works: code has checked them all.' : 'It is as small as the best one we know.') : <>There is a smaller change: {nums(smallest!.numbers)}. <button className="link" onClick={fix}>Show it</button></>}</p>;
  } else if (byHand && report.lucky) note = <p>Still getting through: {list(through)}.</p>;
  else if (!moved && report.lucky && winnable) note = <p><b>Your turn.</b> Slide a ruler until every red tick is gone.</p>;
  else if (!moved && report.lucky) note = <p>Slide the rulers. This one is harder than it looks.</p>;

  return (
    <>
      <header>
        <a className="brand" href="#top">Lucky Marks<Tick /></a>
        <nav><a href="#live">Try it</a><a href="#results">Results</a><a href="#how">How it works</a></nav>
      </header>
      <main id="top">
        <Opening />
        <Live play={play} />
        <Students open={bench} />

        <section className="turn" id="fix">
          <h2>Can you make the question fair?</h2>
          <p className="lead">Slide a ruler. On red, a wrong method still gets full marks. On green, every mistake we know is caught. Striped numbers do not fit the question.</p>
          <div className="pick" ref={topics} role="group" aria-label="Choose a question">
            {own && <button aria-pressed={open === 'own'} onClick={() => show('own', own.question)}>Your question</button>}
            {READY.map((r) => <button key={r.id} aria-pressed={open === r.id} onClick={() => show(r.id, r.question)}>{r.title}</button>)}
          </div>
          <div className="bench" id="page">
            <Asked {...{ q, n }} set={change} />
            <div className={q.slots.length > 2 ? 'rulers many' : 'rulers'}>{q.slots.map((s, i) => <Ruler key={s.name} {...{ q, n }} name={s.name} label={`Number ${i + 1}`} set={change} />)}</div>
            <p ref={status} tabIndex={-1} className={report.lucky ? 'count bad' : 'count good'} aria-live="polite">
              {report.lucky ? `${say(report.lucky)} wrong ${report.lucky === 1 ? 'method still gets' : 'methods still get'} full marks` : `Fair against all ${report.outcomes.length} wrong methods we tried`}
            </p>
            <p className="right">Right answer: <b><Answer v={report.answer} {...{ q, n }} /></b></p>
            {note && <div className="note">{note}</div>}
            <ul className="slips">{report.outcomes.filter((o) => o.method.source !== 'code' || o.lucky || atHome.has(o.method.id)).map((o) => <Slip key={o.method.id} m={o.method} {...{ q, n }} v={o.answer} lucky={o.lucky} />)}</ul>
            <div className="bar">
              {startLucky > 0 && <button className="go" onClick={fix}>{winnable ? 'Show the smallest fix' : 'Fix it with more than one question'}</button>}
              {startLucky === 0 && open === 'own' && <button className="go" onClick={danger}>Show numbers that would fail</button>}
              {ready && winnable && <button onClick={() => void plain()} disabled={ai.busy}>{ai.busy ? 'Plain AI is thinking' : 'Let plain AI try'}</button>}
              {moved && <button className="link" onClick={() => { setN(home); setShown(null); }}>Reset numbers</button>}
            </div>
            {winnable && startLucky > 0 && <fieldset className="keep"><legend>When we fix it, keep</legend>
              {report.answer instanceof Rat && <label><input type="checkbox" checked={keep.answer} onChange={(e) => setKeep({ ...keep, answer: e.target.checked })} />the same answer</label>}
              <label><input type="checkbox" checked={keep.digits} onChange={(e) => setKeep({ ...keep, digits: e.target.checked })} />the number of digits</label>
            </fieldset>}
            {ai.error && <p className="error" role="alert">{ai.error}</p>}
            {open === 'own' && own && <div className="who">
              <p>AI read your question and wrote {q.methods.length - sums} wrong methods.{sums > 0 && ` Code then tried ${sums} one-step sums with the same numbers. One appears here only if it gets full marks.`} Check that they match mistakes you have seen.</p>
              <p>{own.twice ? 'The right answer was read twice, separately, and both readings agree on other numbers too.' : 'The right answer was read only once, because the AI could not answer twice just now. Please check it yourself.'}</p>
            </div>}
          </div>
        </section>

        <Worksheet />

        <Bank />

        <Results />

        <section className="sure" id="sure">
          <h2>Is 45 out of 64 just luck?</h2>
          <p>No. We gave the same shortcut random pairs of about the same size that share a factor, and it passed about {Math.round(100 * audit.chance.allQuestions)}% of the time. On the real problems it passed {Math.round(100 * audit.subtractGetsFullMarks / audit.questions)}%. Subtracting works whenever the gap between two numbers goes into both of them, and the numbers people choose for these problems do that more often than chance.</p>
          <p>Some of the 64 use the same pair of numbers. Counting each pair once, it is {audit.distinctPairsSubtract} of {audit.distinctPairs}, or {Math.round(100 * audit.distinctPairsSubtract / audit.distinctPairs)}%, against {Math.round(100 * audit.chance.distinctPairs)}%.</p>
          <p>These are word problems, such as sharing jugs of water and sports drink equally between stations. The answer to each is a highest common factor. They come from <a href="https://github.com/chaochun/nlu-asdiv-dataset">ASDiv</a>, a public research set built from school sites such as IXL and Khan Academy. We publish <a href="https://github.com/samarthkumble/lucky-marks/blob/main/data/hcf-audit.json">the numbers and the id of each one</a>, not the wording. One of the 64 also has a third number, which does not change its answer. Without it the score is 44 of 63, still 70%.</p>
          <p>All 19 wrong answers are also just the difference. So a teacher who looks at the whole sheet can spot the shortcut. From a single right answer, nobody can.</p>
        </section>

        <section className="how" id="how">
          <h2>Behind the red pen</h2>
          <ol>
            <li><h3>AI reads</h3><p>Gemini finds the numbers in your question, then writes the right method and some wrong ones as short sums. If it changes your wording, we stop. A second, separate reading must give the same right answers. If the AI cannot answer twice, the page says so.</p></li>
            <li><h3>Code marks</h3><p>Every method runs with exact fractions. Methods that break, repeat another, or are secretly right are thrown out. Code also tries every one-step sum with your numbers, and the usual minus-sign shortcuts, in case the AI missed one.</p></li>
            <li><h3>Code repairs</h3><p>It tries every way to change one number, then two, and stops at the nearest version that catches every method and has a simple answer.</p></li>
            <li><h3>A second program checks</h3><p>It was written separately, and must agree on 10,000 random questions each time the code changes.</p></li>
          </ol>
          <div className="limits">
            <h3>What it cannot do</h3>
            <ul>
              <li>"Caught" means caught among the wrong methods we tried. Children invent others.</li>
              <li>A one-step sum that code finds can also be the last step of right working, so a teacher should look at each one.</li>
              <li>It does not say how many students use each method, and only one teacher has tried it so far. It has not been used in a class yet.</li>
              <li>It only works for questions answered from their numbers. It never sees or marks a student.</li>
            </ul>
            <p>The idea of making this check comes from researchers (<a href="https://arxiv.org/abs/2605.23925">Catching the Correct Answer Trap</a>), and others have written wrong methods as code (<a href="https://arxiv.org/abs/2601.03217">MalruleLib</a>). Lucky Marks brings the two together and repairs the question.</p>
          </div>
        </section>
      </main>
      <footer>
        <p className="last">Every test checks the student.<br />This one checks the question.</p>
        <p>Made by Samarth Kumble for SLAY HACKS 2026, with help from Claude. <a href="https://github.com/samarthkumble/lucky-marks">See the code</a></p>
      </footer>
    </>
  );
}
