import { Tick } from './Pen.js';

const PAPER = 'https://arxiv.org/abs/2605.23925';
/** Evidence from real students. The counts are from Imran and Bulathwela (2026); the handwriting is ours. */
export function Students({ open }: { open: (id: string) => void }) {
  return (
    <section className="students" id="students">
      <h2>Real students get lucky marks too</h2>
      <p>Researchers studied 20,964 real answers from students on Eedi, a maths platform for schools. In 343 of them the answer was right and the thinking was wrong. We call those lucky marks. <b>Just two questions account for 71% of them.</b></p>
      <div className="pair">
        <article className="paper">
          <p className="ask">What is (-8) - (-5)?</p>
          <p className="hand">8 - 5 = 3<br />so -3</p><Tick label="Marked right" />
          <p><b>138</b> lucky marks on this question. One shortcut: 8 - 5 is 3, then a minus, without knowing why.</p>
          <button className="go" onClick={() => open('negative')}>Test this question</button>
        </article>
        <article className="paper">
          <p className="ask"><span className="frac"><span>?</span><span>10</span></span> = <span className="frac"><span>9</span><span>15</span></span></p>
          <p className="hand">9 - 3 = 6<br />so 6</p><Tick v={2} label="Marked right" />
          <p><b>107</b> lucky marks on this one. One shortcut: 9 - 3 happens to be 6.</p>
          <button className="go" onClick={() => open('gap')}>Test this question</button>
        </article>
      </div>
      <p className="punch">The students changed. The two questions did not.</p>
      <p>The researchers ask question writers to check whether a known mistake gives the right answer, and to change the numbers if it does. Lucky Marks does that check, and then checks the new numbers too. That matters: turn the first question round to (-5) - (-8), and a student who only forgets the minus signs now gets full marks. No single version catches both mistakes, so Lucky Marks writes a pair. In the second question it flags one more shortcut, 15 - 9 = 6. Changing 15 to 18 makes the answer 5, and neither shortcut works any more.</p>
      <p className="fine">Counts from Imran and Bulathwela, <a href={PAPER}>Catching the Correct Answer Trap</a> (2026). The handwriting here is ours.</p>
    </section>
  );
}
