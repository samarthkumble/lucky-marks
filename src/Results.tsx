import gemini from '../eval/results/plain-1.json';
import chatgpt from '../eval/results/plain-chatgpt.json';
import unseen from '../eval/results/unseen-2.json';
import before from '../eval/results/unseen-1.json';

const Tick = () => <svg viewBox="0 0 48 48" role="img" aria-label="Marked right"><path d="M6 27c4 4 7 8 10 13C22 25 31 13 43 5" /></svg>;
const Lucky = ({ top, bottom, a, b }: { top: React.ReactNode; bottom: React.ReactNode; a: string; b: string }) => (
  <span className="swap"><span className="frac"><span>{top}</span><span>{bottom}</span></span> = <span className="frac"><span>{a}</span><span>{b}</span></span><Tick /></span>
);
const REPO = 'https://github.com/samarthkumble/lucky-marks/blob/main/eval';

/** What happened when we asked AI alone to do our job, and how well the reader works. Good and bad. */
export function Results() {
  const rows: [string, { fixed: number; leaks: number; broken: number }][] = [
    ['Small AI, on its own', gemini.total.plain], ['Small AI, given our list of wrong methods', gemini.total.told],
    ['Strong AI, on its own', chatgpt.total.plain], ['Strong AI, given our list of wrong methods', chatgpt.total.told],
    ['Lucky Marks', { fixed: gemini.total.ours.fixed, leaks: 0, broken: 0 }],
  ];
  return (
    <section className="results" id="results">
      <h2>We asked AI to fix 16/64. It gave us 19/95.</h2>
      <p>Cross out the sixes in 16/64 and you get the right answer by luck. Cross out the nines in 19/95 and the same thing happens. It is a small, fast AI, the kind many apps use. It swapped one lucky question for another, and did that with all four lucky fractions we gave it.</p>
      <p className="swaps"><Lucky top={<>1<s>6</s></>} bottom={<><s>6</s>4</>} a="1" b="4" /><Lucky top={<>1<s>9</s></>} bottom={<><s>9</s>5</>} a="1" b="5" /></p>
      <h3>39 faulty questions, five ways to fix them</h3>
      <div className="scroll" tabIndex={0} role="region" aria-label="Results of fixing 39 questions">
        <table>
          <thead><tr><th scope="col">Who fixed them</th><th scope="col">Fixed</th><th scope="col">A wrong method still passes</th><th scope="col">Question broken</th></tr></thead>
          <tbody>{rows.map(([who, t]) => <tr key={who}><th scope="row">{who}</th><td className="score">{t.fixed}</td><td>{t.leaks}</td><td>{t.broken}</td></tr>)}</tbody>
        </table>
      </div>
      <p>So a strong AI can do this too, once it has the list. On its own it missed {chatgpt.total.plain.leaks}, and nothing told it so. That is what Lucky Marks adds: the wrong methods to look for, and a check that says when you are done. Ours gets all 39 because it is marked by the same list it searches.</p>
      <p className="fine">Small AI: Gemini 3.1 and 3.5 Flash-Lite, one question at a time. Strong AI: ChatGPT, shown as 6.3 Astra Medium, all 39 in one message. Each was run once.</p>
      <h3>Can it read your question?</h3>
      <p>We wrote 20 questions the AI had never seen and ran them once. It handled {unseen.total.handled}, and never showed a wrong answer. One of those {unseen.total.handled} was refused for the wrong reason, so call it 18: a lucky mark in our own test. An earlier unseen set scored only {before.total.handled}, which is how we found what to repair.</p>
      <p>Every score, including the bad ones, is in our <a href={`${REPO}/DIARY.md`}>bug diary</a>. You can also <a href="/tests.html">run the tests yourself</a>.</p>
    </section>
  );
}
