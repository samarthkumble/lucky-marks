/** Turns a sum in our tiny language into something a person would write on paper. */
import type { Method, Numbers } from './check.js';

const UP: Record<string, string> = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
/** "(a * b) / 2" with 3 and 8 becomes "(3 × 8) ÷ 2". Returns null when the sum needs tests or odd functions. */
export function asSum(code: string, n: Numbers): string | null {
  let s = code.replace(/\b(gcd|lcm)\(\s*([^(),]+?)\s*,\s*([^(),]+?)\s*\)/g, (_, f: string, x: string, y: string) => `${f === 'gcd' ? 'HCF' : 'LCM'} of ${x} and ${y}`);
  if (/\b(?!HCF|LCM|of|and)[a-zA-Z]{2,}\b|[<>=!"]/.test(s)) return null;
  s = s.replace(/\b([a-z])\b/g, (m, k: string) => (n[k] === undefined ? m : n[k]!.startsWith('-') ? `(${n[k]})` : n[k]!));
  s = s.replace(/\s*\*\s*/g, ' × ').replace(/\s*\/\s*/g, ' ÷ ').replace(/\s*\+\s*/g, ' + ').replace(/\s+-\s*|(?<=[\d)])-/g, ' - ').replace(/\s*\^\s*(\d)\b/g, (_, d: string) => UP[d]!);
  s = s.replace(/\(\s+/g, '(').replace(/\s+\)/g, ')').replace(/^\(([^()]*)\)$/, '$1').trim();
  return s.length <= 34 ? s : null;
}
/** The child's working for one method: our own words for ready questions, the real sum for the rest. */
export function working(m: Method, n: Numbers): string {
  const size = (k: string) => (n[k] ?? '').replace(/^-/, '');
  const own = m.working.replace(/\{(big|small|size):(\w)(?:,(\w))?\}/g, (_, how: string, a: string, b = a) => size((+size(a) >= +size(b)) === (how !== 'small') ? a : b))
    .replace(/\{(\w+)\}/g, (x, k: string) => n[k] ?? x);
  if (m.source === 'library') return own;
  return asSum(m.code, n) ?? (/\w\(|[=<>]/.test(own) ? '' : own.replaceAll('*', '×').replaceAll('/', '÷'));
}
