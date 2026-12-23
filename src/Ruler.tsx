import { useMemo, useRef } from 'react';
import { landscape, type Numbers, type Question } from './engine/check.js';

/** A ruler under one number. Red values let a wrong method through, green ones are fair. The pointer stays still and the ruler slides. */
export function Ruler({ q, n, name, label, set }: { q: Question; n: Numbers; name: string; label: string; set: (n: Numbers) => void }) {
  const rest = q.slots.filter((s) => s.name !== name).map((s) => n[s.name]).join('|');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const marks = useMemo(() => landscape(q, n, name), [q, name, rest]);
  const at = marks.findIndex((m) => +m.v === +n[name]!);
  const drag = useRef<{ x: number; from: number; moved: boolean } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  /** The width of one step on screen, measured, because the stylesheet gives it in rem. */
  const gap = () => box.current!.querySelector<HTMLElement>('.strip span')!.offsetWidth;
  /** The allowed value nearest to a place on the ruler. */
  const go = (i: number) => {
    const c = Math.max(0, Math.min(marks.length - 1, i));
    for (let d = 0; d < marks.length; d++) for (const j of [c + d, c - d]) if (marks[j] && marks[j].kind !== 'none') { if (marks[j].v !== n[name]) set({ ...n, [name]: marks[j].v }); return; }
  };
  const hop = (d: 1 | -1) => { for (let i = at + d; marks[i]; i += d) if (marks[i]!.kind !== 'none') { set({ ...n, [name]: marks[i]!.v }); return; } };
  const now = marks[at]?.kind;
  return (
    <div className="ruler" ref={box} role="slider" tabIndex={0} aria-label={`${label}, now ${n[name]}`} aria-valuemin={+marks[0]!.v} aria-valuemax={+marks.at(-1)!.v} aria-valuenow={+n[name]!}
      aria-valuetext={`${n[name]}, ${now === 'fair' ? 'fair' : 'a wrong method passes'}`}
      onKeyDown={(e) => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); hop(d as 1 | -1); } }}
      onPointerDown={(e) => { drag.current = { x: e.clientX, from: at, moved: false }; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => { const g = drag.current; if (!g) return; const k = (g.x - e.clientX) / gap(); if (Math.abs(k) > 0.35) g.moved = true; if (g.moved) go(Math.round(g.from + k)); }}
      onPointerUp={(e) => { const g = drag.current; drag.current = null; if (!g || g.moved) return; const r = box.current!.getBoundingClientRect(); go(at + Math.round((e.clientX - r.left - r.width / 2) / gap())); }}
      onPointerCancel={() => (drag.current = null)}>
      <div className="strip" style={{ transform: `translateX(calc(${-at} * var(--gap)))` }}>
        {marks.map((m, i) => <span key={m.v} className={i === at ? `${m.kind} now` : m.kind} style={{ left: `calc(${i} * var(--gap))` }}><i />{m.v}</span>)}
      </div>
      <span className="handle" aria-hidden="true" />
    </div>
  );
}
