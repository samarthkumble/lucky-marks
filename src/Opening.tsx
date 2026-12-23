import { useEffect, useState } from 'react';
import audit from '../data/hcf-audit.json';

const STEP = 42;
const calm = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The whole idea in one picture: 64 real questions, one wrong rule, marked in front of you. */
export function Opening() {
  const rows = audit.rows, all = rows.length;
  const [done, setDone] = useState(() => (calm() ? all : 0));
  useEffect(() => {
    if (done >= all) return;
    const t = setTimeout(() => setDone(done + 1), done === 0 ? 700 : STEP);
    return () => clearTimeout(t);
  }, [done, all]);
  const passed = (r: (typeof rows)[number]) => r.lucky.includes('subtract');
  const score = rows.slice(0, done).filter(passed).length;
  return (
    <section className="opening">
      <div className="says">
        <h1>The wrong method passes this test.</h1>
        <p>Here are {all} real school questions about highest common factors. We never worked one out. We only took the small number from the big one. In a quiz where you type just the answer, nobody would know.</p>
        <p className="total" aria-live="off"><span>{score}</span><span>{all}</span></p>
        <p className="sr" role="status">{done >= all ? `Score: ${score} out of ${all}` : ''}</p>
        <div className="bar">
          <a className="go" href="#live">Watch it test a question</a>
          {done >= all && !calm() && <button className="plain" onClick={() => setDone(0)}>Mark it again</button>}
        </div>
      </div>
      <ol className="paper" aria-label={`${all} real questions. Subtracting gives the right answer in ${audit.subtractGetsFullMarks}.`}>
        {rows.map((r, i) => (
          <li key={r.id} title={`${r.b} - ${r.a} = ${r.b - r.a}. Highest common factor: ${r.answer}`}>
            <span>{r.a}, {r.b}</span><b className={r.b - r.a > 99 ? 'long' : ''}>{r.b - r.a}</b>
            {i < done && <svg viewBox="0 0 48 48" aria-hidden="true">{passed(r) ? <path d="M6 27c4 4 7 8 10 13C22 25 31 13 43 5" /> : <path className="no" d="M11 10c8 9 17 18 27 29M37 9C28 19 20 28 10 39" />}</svg>}
          </li>
        ))}
      </ol>
    </section>
  );
}
