import { pretty, type Numbers, type Question } from './engine/check.js';
import type { Value } from './engine/lang.js';
import { Rat } from './engine/rational.js';

const PAIR = /\{(\w)\}\/\{(\w)\}/g;
const decimal = (q: Question) => q.slots.some((s) => s.value.includes('.'));

export function Answer({ v, q, n }: { v: Value | null; q: Question; n: Numbers }) {
  if (v === null) return <>gets stuck</>;
  if (v instanceof Rat) return <Num r={v} dec={decimal(q)} />;
  if (v === 'equal') return <>the same</>;
  const side = v === 'left' ? 0 : 1, f = [...q.text.matchAll(PAIR)][side];
  if (f) return <Frac a={n[f[1]!]!} b={n[f[2]!]!} />;
  return <>{n[q.slots[side]?.name ?? ''] ?? v}</>;
}
const Num = ({ r, dec }: { r: Rat; dec: boolean }) => { const t = pretty(r, dec), [a, b] = t.split('/'); return b ? <Frac a={a!} b={b} /> : <>{t}</>; };
export const Frac = ({ a, b }: { a: string; b: string }) => <span className="frac" role="img" aria-label={`${a} over ${b}`}><span>{a}</span><span>{b}</span></span>;
