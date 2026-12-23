import '@fontsource-variable/lexend';
import '@fontsource/kalam/400.css';
import '@fontsource/kalam/700.css';
import '../style.css';
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { plainTest, FAULTY } from './plain.js';
import { readTest, SETS } from './read.js';

/** The same tests we report, run live against this site. Results also land on window.results for copying. */
function Page() {
  const [lines, setLines] = useState<string[]>([]), [busy, setBusy] = useState(''), [total, setTotal] = useState('');
  const add = (x: string) => setLines((l) => [...l, x]);
  async function go(kind: 'read1' | 'read2' | 'read3' | 'plain') {
    setBusy(kind); setLines([]); setTotal('');
    const r = kind !== 'plain'
      ? await readTest('', +kind.slice(4) as 1 | 2 | 3, (x) => add(`${x.ok ? 'Right' : 'Missed'}: ${x.ask} ${x.got ?? x.error ?? ''}${x.lucky.length ? `. Gets through: ${x.lucky.join(', ')}` : ''}`))
      : await plainTest('', (x) => add(`${x.id} ${Object.values(x.n).join(', ')}. Plain AI: ${x.plain.kind} (${Object.values(x.plain.numbers ?? {}).join(', ')}). Given the list: ${x.told.kind} (${Object.values(x.told.numbers ?? {}).join(', ')}). Ours: ${x.ours.lucky ? 'leaks' : 'fixed'} (${Object.values(x.ours.numbers).join(', ')})`));
    (window as unknown as { results: Record<string, unknown> }).results = { ...(window as unknown as { results?: object }).results, [kind]: r };
    setTotal(JSON.stringify(r.total, null, 1)); setBusy('');
  }
  return (
    <main className="tests">
      <h1>Run our tests</h1>
      <p>These send real questions to the AI behind this site and mark the replies. Our published results come from this page.</p>
      <div className="bar">
        <button className="go" disabled={!!busy} onClick={() => void go('read3')}>Can the AI read {SETS[3].length} unseen questions?</button>
        {([1, 2] as const).map((k) => <button key={k} disabled={!!busy} onClick={() => void go(`read${k}`)}>Practice set {k}</button>)}
        <button className="go" disabled={!!busy} onClick={() => void go('plain')}>Plain AI against ours, {FAULTY.length} questions</button>
      </div>
      {busy && <p role="status">Running. {lines.length} done. It goes slowly on purpose, to stay inside the free limit.</p>}
      {total && <pre>{total}</pre>}
      <ol>{lines.map((l, i) => <li key={i}>{l}</li>)}</ol>
      <p><a href="/">Back to Lucky Marks</a></p>
    </main>
  );
}
createRoot(document.getElementById('root')!).render(<Page />);
