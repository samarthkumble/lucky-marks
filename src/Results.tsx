import gemini from '../eval/results/plain-1.json';
import chatgpt from '../eval/results/plain-chatgpt.json';
import { Tick } from './Pen.js';

const Scrap = ({ title, top, bottom, a, b, v }: { title: string; top: React.ReactNode; bottom: React.ReactNode; a: string; b: string; v: number }) => (
  <figure className="scrap"><figcaption>{title}</figcaption>
    <p className="hand"><span className="frac"><span>{top}</span><span>{bottom}</span></span> = <span className="frac"><span>{a}</span><span>{b}</span></span></p><Tick v={v} label="Marked right" />
  </figure>
);
const REPO = 'https://github.com/samarthkumble/lucky-marks/blob/main/eval';

/** What happened when we asked AI alone to do our job, and how well the reader works. Good and bad. */
export function Results() {
  const of = gemini.total.questions;
  const rows: [string, { fixed: number; leaks: number; broken: number }][] = [
    ['Small AI, on its own', gemini.total.plain], ['Small AI, given our list', gemini.total.told],
    ['ChatGPT, on its own', chatgpt.total.plain], ['ChatGPT, given our list', chatgpt.total.told],
    ['Lucky Marks', { fixed: gemini.total.ours.fixed, leaks: 0, broken: 0 }],
  ];
  return (
    <section className="results" id="results">
      <h2>We asked a small AI to fix a faulty question.</h2>
      <div className="scraps">
        <Scrap title="We gave it" top={<>1<s>6</s></>} bottom={<><s>6</s>4</>} a="1" b="4" v={0} />
        <svg className="arrow" viewBox="0 0 90 40" aria-hidden="true"><path d="M4 24C26 12 54 12 80 20M66 7l16 13-19 11" /></svg>
        <Scrap title="It gave back" top={<>1<s>9</s></>} bottom={<><s>9</s>5</>} a="1" b="5" v={1} />
      </div>
      <p className="punch">Different numbers. Exactly the same fault.</p>
      <p>Cross out the sixes in 16/64 and you get the right answer by luck. Cross out the nines in 19/95 and it happens again. The small AI did this with all four lucky fractions we gave it.</p>

      <h3>{of} faulty questions. How many got fixed?</h3>
      <ol className="squares">{rows.map(([who, t]) => (
        <li key={who}><p>{who}</p><div aria-hidden="true">{Array.from({ length: of }, (_, i) => <i key={i} className={i < t.fixed ? 'on' : ''} />)}</div>
          <p><b>{t.fixed}</b> of {of}<small>{t.leaks || t.broken ? `${t.leaks} still faulty${t.broken ? `, ${t.broken} broken` : ''}` : 'all fixed'}</small></p></li>
      ))}</ol>
      <p>Even a strong AI left {chatgpt.total.plain.leaks} of {of} questions faulty until we gave it our list of wrong methods. Then it matched us. Lucky Marks brings the list for ten topics, and checks every repair on any question it can read. Ours gets all {of} because it is marked by the same list it searches.</p>
      <p className="fine">Fixed means that no wrong method on our list still gets full marks. Small AI: Gemini 3.1 and 3.5 Flash-Lite, one question at a time. ChatGPT: shown as 6.3 Astra Medium, all {of} in one message. Each was run once.</p>

      <h3>Can it read your question?</h3>
      <p>We wrote 20 questions the AI had never seen and ran them once. It read 16, rightly refused 2 and never showed a wrong answer. Our first version managed 4. One trap it missed was in (-9) - (-4), the shortcut shown above, so code now tries the minus-sign shortcuts itself.</p>
      <h3>What a teacher said</h3>
      <blockquote>I used your application, it's great. I tried HCF concept question and it helped me identify variable in which students won't misunderstand the method.</blockquote>
      <p className="fine">From Samarth's high school maths teacher, who tested a highest common factor question. Shared with her permission, spelling corrected. One teacher, not a trial.</p>
      <p>The bugs, and the scores good and bad, are in our <a href={`${REPO}/DIARY.md`}>bug diary</a>.</p>
    </section>
  );
}
