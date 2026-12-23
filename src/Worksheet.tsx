import { useMemo, useState } from 'react';
import { fill, repair, sheet, type Numbers } from './engine/check.js';
import { READY } from './engine/library.js';

const base = READY.find((r) => r.id === 'hcf')!;
const Tick = () => <svg viewBox="0 0 48 48" role="img" aria-label="right"><path d="M6 27c4 4 7 8 10 13C22 25 31 13 43 5" /></svg>;

/** The first eight real questions as one worksheet, and what a child who only subtracts would score. */
export function Worksheet() {
  const [fixed, setFixed] = useState(false);
  const better = useMemo<Numbers[]>(() => {
    const used = new Set<string>();
    return base.sheet!.map((n) => {
      const q = { ...base.question, slots: base.question.slots.map((s) => ({ ...s, value: n[s.name]! })) };
      let f = repair(q)!.numbers;
      for (let k = 1; used.has(JSON.stringify(f)) && k < 9; k++) f = repair({ ...q, slots: q.slots.map((s, i) => (i ? { ...s, value: String(+s.value + 2 * k) } : s)) })!.numbers;
      used.add(JSON.stringify(f));
      return f;
    });
  }, []);
  const sets = fixed ? better : base.sheet!;
  const rows = sheet(base.question, sets).sort((a, b) => base.question.methods.indexOf(a.method) - base.question.methods.indexOf(b.method));
  const top = Math.max(...rows.map((r) => r.score));
  return (
    <section className="sheet" id="sheet">
      <h2>{fixed ? `Same worksheet, new numbers: subtracting now gets ${rows[0]!.score} out of ${sets.length}` : `Eight real questions in a row: a child who only subtracts gets ${rows[0]!.score} right`}</h2>
      <p>{fixed ? 'Code changed as few numbers as it could.' : 'These are the first eight of the 64, in their own order.'} Each one starts: {fill(base.question.text, sets[0]!)}</p>
      <div className="scroll" tabIndex={0} role="region" aria-label="Marks for each wrong method">
        <table>
          <thead><tr><th scope="col">Wrong method</th>{sets.map((s, i) => <th scope="col" key={i}>{s.a}<br />{s.b}</th>)}<th scope="col">Marks</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.method.id} className={r.score && r.score === top ? 'top' : ''}><th scope="row">{r.method.name}</th>{r.marks.map((x, i) => <td key={i}>{x ? <Tick /> : <span aria-label="wrong">0</span>}</td>)}<td className="score">{r.score}/{sets.length}</td></tr>)}</tbody>
        </table>
      </div>
      <button className={fixed ? 'plain' : 'go'} onClick={() => setFixed(!fixed)}>{fixed ? 'Show the first version' : 'Fix the worksheet'}</button>
    </section>
  );
}
