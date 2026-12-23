import { useEffect, useMemo, useRef, useState } from 'react';
import bank from '../data/bank.json';
import { bankQuestion, shortcuts } from './engine/bank.js';
import { check, original, repair, show, type Numbers } from './engine/check.js';
import { asSum } from './engine/words.js';
import { Cross, Tick } from './Pen.js';

const N = bank.flagged.length, GRADES = Object.entries(bank.grades);
const START = Math.max(0, bank.flagged.findIndex((f) => f.id === 'nluds-0579'));
const calm = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
/** One flagged problem, worked out by the same engine as the rest of the page. */
function work(i: number) {
  const f = bank.flagged[i]!, q = bankQuestion(f.right, f.numbers);
  q.methods = shortcuts(q);
  const home = original(q), before = check(q, home), fix = repair(q)!, hit = before.outcomes.filter((o) => o.lucky);
  const m = (hit.find((o) => o.method.code.length > 1) ?? hit[0]!).method;
  return { f, q, home, before, fix, m, after: fix.report.outcomes.find((o) => o.method === m || o.method.id === m.id)! };
}
const Line = ({ code, n, v, mark }: { code: string; n: Numbers; v: string; mark: 'tick' | 'cross' | null }) => {
  const sum = /^\w$/.test(code) ? null : asSum(code, n);
  return <p className="hand">{sum ? `${sum} = ${v}` : v}{mark === 'tick' ? <Tick label="Full marks" /> : mark === 'cross' ? <Cross label="Caught" /> : null}</p>;
};

/** All the problems of a public question bank, one square each. The repair runs here, in the reader's browser. */
export function Bank() {
  const [at, setAt] = useState(START), [done, setDone] = useState(0), [took, setTook] = useState(0), [busy, setBusy] = useState(false);
  const w = useMemo(() => work(at), [at]);
  const board = useRef<HTMLDivElement>(null), stop = useRef(false);
  useEffect(() => () => { stop.current = true; }, []);
  function all() {
    setBusy(true); stop.current = false;
    let i = 0, spent = 0;
    const go = () => {
      const t = performance.now();
      while (i < N && performance.now() - t < (calm() ? 60 : 14)) { const r = work(i); if (r.fix.report.lucky) break; i++; }
      spent += performance.now() - t; setDone(i);
      if (i < N && !stop.current) requestAnimationFrame(go); else { setTook(spent / 1000); setBusy(false); }
    };
    requestAnimationFrame(go);
  }
  /** The red squares are small, so a tap picks the nearest one. */
  function pick(e: React.MouseEvent) {
    let best = -1, far = 45;
    board.current?.querySelectorAll<HTMLElement>('i[data-i]').forEach((el) => { const b = el.getBoundingClientRect(), d = Math.hypot(b.x + b.width / 2 - e.clientX, b.y + b.height / 2 - e.clientY); if (d < far) { far = d; best = +el.dataset.i!; } });
    if (best >= 0) setAt(best);
  }
  const fixed = at < done, copy = w.m.code.length === 1, changed = w.q.slots.filter((s) => w.fix.numbers[s.name] !== s.value);
  return (
    <section className="bank" id="bank">
      <h2>{done === N ? `All ${N} questions repaired` : 'Then we tested a whole question bank'}</h2>
      <p className="lead">Every square is a real school word problem, {bank.used.toLocaleString('en')} in all. In the red ones, one quick step, or just copying a number, gives the right answer.</p>
      <div className="grades" ref={board} onClick={pick} role="img" aria-label={`${N} of ${bank.used} problems can be passed with a shortcut`}>
        {GRADES.map(([g, s]) => { const red = [...s].filter((c) => c === '1').length; return (
          <div key={g}><p><b>Grade {g}</b><small>{red} of {s.length}</small></p>
            <div>{[...s].map((c, i) => { if (c === '0') return <i key={i} />; const me = ORDER.get(`${g}:${i}`)!; return <i key={i} data-i={me} className={`${me < done ? 'ok' : 'red'}${me === at ? ' at' : ''}`} />; })}</div></div>); })}
      </div>
      <p className={done === N ? 'count good' : 'count bad'} aria-live="polite">{done === N ? `Repaired on your device in ${took.toFixed(1)} seconds` : busy ? `${done} of ${N} repaired` : `${N} of ${bank.used.toLocaleString('en')} cannot tell a shortcut from understanding`}</p>
      <div className="bar"><button className="go" onClick={all} disabled={busy || done === N}>Repair all {N}</button><button onClick={() => setAt((at + 37) % N)}>{done === N ? 'Show another one' : 'Show another red one'}</button></div>

      <div className="one" aria-live="polite">
        <div><h3>One of them, grade {w.f.grade}</h3>
          <p>Right working</p><Line code={w.f.right} n={w.home} v={show(w.before.answer)} mark={null} />
          <p>{copy ? 'Shortcut: copy a number from the question' : 'Shortcut: one quick step'}</p><Line code={w.m.code} n={w.home} v={show(w.before.answer)} mark="tick" />
          {w.f.id === 'nluds-0579' && <p className="fine">Think of it as: 3 packs of 4 cupcakes, and 5 get eaten. 7 are left. A child who only adds 3 and 4 is marked right.</p>}</div>
        <div className={fixed || done === N ? 'on' : ''}><h3>{changed.length === 1 ? `Change ${changed[0]!.value} to ${w.fix.numbers[changed[0]!.name]}` : `Change ${changed.length} numbers`}</h3>
          <p>Right working</p><Line code={w.f.right} n={w.fix.numbers} v={show(w.fix.report.answer)} mark={null} />
          <p>The same shortcut</p><Line code={w.m.code} n={w.fix.numbers} v={show(w.after.answer)} mark="cross" /></div>
      </div>
      <p>{bank.factors.either} of them are among the {bank.factors.used} problems about common factors and multiples, mostly in grade 6. In the other {bank.others.used.toLocaleString('en')} it is about 1 in 20. In about 40 the quick step is right if the child knows why, such as multiplying 5 and 7. The answer alone cannot tell you.</p>
      <p>Random numbers would do about the same (13% against 10%), so this is not about careless writers. It is a check that somebody has to do, and it takes your device a second or two.</p>
      <p className="fine">Problems: <a href="https://github.com/chaochun/nlu-asdiv-dataset">ASDiv</a>, those whose answer is one calculation. We publish numbers and ids, not the wording. A second program found the same {N} and agreed with every repair. Every flagged problem was read twice by AI, and 12 where the shortcut was right thinking were taken out. Some of the rest are steps that few children would try. The right sums came with the problems, so no AI was needed here. <a href="https://github.com/samarthkumble/lucky-marks/blob/main/eval/BIG-AUDIT.md">Rules, written before the first run, and results</a>.</p>
    </section>
  );
}
/** Which red square belongs to which flagged problem. */
const ORDER = (() => {
  const out = new Map<string, number>(), next: Record<string, number[]> = {};
  bank.flagged.forEach((f, i) => (next[f.grade] ??= []).push(i));
  for (const [g, s] of GRADES) { let j = 0; [...s].forEach((c, i) => { if (c === '1') out.set(`${g}:${i}`, next[g]![j++]!); }); }
  return out;
})();
