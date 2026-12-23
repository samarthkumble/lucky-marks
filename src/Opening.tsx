import { useEffect, useState } from 'react';
import audit from '../data/hcf-audit.json';
import { Cross, Loop, Tick } from './Pen.js';

const STEP = 42;
const calm = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Small fixed tilts, so the handwriting looks written and stays the same on every visit. */
const tilt = (i: number) => `rotate(${((i * 37) % 7) - 3}deg) translateY(${(i * 13) % 3}px)`;

/** The whole idea in one picture: 64 real word problems, one wrong rule, marked in front of you. */
export function Opening() {
  const rows = audit.rows, all = rows.length;
  const [done, setDone] = useState(() => (calm() ? all : 0));
  useEffect(() => {
    if (done >= all) return;
    const t = setTimeout(() => setDone(done + 1), done === 0 ? 700 : STEP);
    return () => clearTimeout(t);
  }, [done, all]);
  const passed = (r: (typeof rows)[number]) => r.lucky.includes('subtract');
  const score = rows.slice(0, done).filter(passed).length, end = done >= all;
  return (
    <section className="opening">
      <div className="says">
        <h1><span>The wrong </span><span>method <span className="under">passes<svg className="pen" viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden="true"><path d="M3 7C60 2 130 3 190 6" /><path d="M9 16C70 10 140 11 198 14" /></svg></span> </span><span>this test.</span></h1>
        <p>We answered {all} real word problems with the same wrong method. In a quiz where you type just the answer, one right answer tells nobody how you got it.</p>
        <div className="bar">
          <a className="go" href="#live">Watch it test a question<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3v13M4.5 10.5L10 16l5.5-5.5" /></svg></a>
          {end && !calm() && <button className="quiet" onClick={() => setDone(0)}>Mark it again</button>}
        </div>
      </div>
      <div className="desk">
        <div className="under-sheet" aria-hidden="true" />
        <div className="answer-sheet">
          <div className="top">
            <div><p className="title">Highest common factor</p><p className="hand">I just subtracted them.</p></div>
            <div className="score" aria-hidden="true"><p className="hand">{score}/{all}</p><Loop on={end} /></div>
          </div>
          <ol aria-label={`${all} real word problems whose answer is a highest common factor. Subtracting gives the right answer in ${audit.subtractGetsFullMarks}.`}>
            {rows.map((r, i) => (
              <li key={r.id} title={`${r.b} - ${r.a} = ${r.b - r.a}. Highest common factor: ${r.answer}`}>
                <span>{r.a}, {r.b}</span><b className={r.b - r.a > 99 ? 'long' : ''} style={{ transform: tilt(i) }}>{r.b - r.a}</b>
                {i < done && (passed(r) ? <Tick v={i * 7} /> : <Cross v={i} />)}
              </li>
            ))}
          </ol>
          <p className={end ? 'verdict-line on' : 'verdict-line'}>{Math.round((100 * audit.subtractGetsFullMarks) / all)}% with the wrong method</p>
          <p className="sr" role="status">{end ? `Score: ${score} out of ${all}` : ''}</p>
        </div>
      </div>
    </section>
  );
}
