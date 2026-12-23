/** Everything the red pen draws. A few versions of each mark, so a page of them looks written and not stamped. */
import { original, type Numbers, type Question } from './engine/check.js';

const TICKS = ['M6 27c4 4 7 8 10 13C22 25 31 13 43 5', 'M5 24c4 4 8 10 11 16C21 24 32 11 45 4', 'M8 29c3 3 5 6 8 11C20 27 29 14 41 7', 'M4 28c5 3 9 7 12 12C23 24 30 14 44 2'];
const CROSSES = [['M10 9c9 9 18 20 28 31', 'M38 8C28 18 20 28 9 40'], ['M9 12c10 8 19 17 30 27', 'M36 7C29 18 19 30 11 41'], ['M12 8c7 11 16 21 26 30', 'M39 11C28 19 18 28 8 38']];

export const Tick = ({ v = 0, label }: { v?: number; label?: string }) => (
  <svg className="pen tick" viewBox="0 0 48 48" {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}><path d={TICKS[v % 4]} /></svg>
);
export const Cross = ({ v = 0, label }: { v?: number; label?: string }) => (
  <svg className="pen cross" viewBox="0 0 48 48" {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}>{CROSSES[v % 3]!.map((d) => <path key={d} d={d} />)}</svg>
);
/** The loop a teacher draws round a mark: two turns, not quite closed. */
export const Loop = ({ on = true }: { on?: boolean }) => (
  <svg className={on ? 'pen loop' : 'pen loop off'} viewBox="0 0 178 104" preserveAspectRatio="none" aria-hidden="true"><path pathLength={100} d="M148 16C112 2 42 2 17 35C-6 70 38 101 95 99C152 97 179 67 170 40C161 13 101 3 58 11C23 18 5 48 19 71" /></svg>
);

/** The question with its numbers marked. A number that changed is crossed out in red and the new one written above it. */
export function Corrected({ q, n }: { q: Question; n: Numbers }) {
  const home = original(q);
  return <>{q.text.split(/(\{\w\})/g).map((p, i) => {
    const k = /^\{(\w)\}$/.exec(p)?.[1];
    if (!k) return p;
    if (n[k] === home[k]) return <span className="num" key={i}>{n[k]}</span>;
    return <span className="fixed" key={i}><del>{home[k]}<svg className="pen" viewBox="0 0 48 48" preserveAspectRatio="none" aria-hidden="true"><path d="M1 33C14 27 32 20 47 14" /></svg></del><ins>{n[k]}</ins></span>;
  })}</>;
}
