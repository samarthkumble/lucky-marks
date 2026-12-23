/**
 * A tiny language for sums. Right and wrong methods are both written in it, whether they come from our library
 * or from the AI. It has numbers, slots, + - * / ^, comparisons, if() and a short list of functions.
 * No loops, no assignment and no access to anything outside, so running a method the AI wrote is safe.
 */
import { Rat, bgcd } from './rational.js';

export type Value = Rat | string;
export type Env = Record<string, Rat>;

type Node =
  | { t: 'num'; v: Rat }
  | { t: 'str'; v: string }
  | { t: 'var'; v: string }
  | { t: 'neg'; a: Node }
  | { t: 'op'; op: string; a: Node; b: Node }
  | { t: 'call'; f: string; args: Node[] };

export class LangError extends Error {}

const MAX_SOURCE = 400;
const TOKEN = /\s*(?:(\d+\.\d+|\d+)|([A-Za-z_]\w*)|"([^"]{0,40})"|(<=|>=|==|!=|[-+*/^(),<>]))/y;

function tokenize(src: string) {
  if (src.length > MAX_SOURCE) throw new LangError('method is too long');
  const out: { k: 'num' | 'id' | 'str' | 'sym'; v: string }[] = [];
  TOKEN.lastIndex = 0;
  const s = src.trimEnd();
  while (TOKEN.lastIndex < s.length) {
    const at = TOKEN.lastIndex;
    const m = TOKEN.exec(s);
    if (!m) throw new LangError(`cannot read "${s.slice(at, at + 12)}"`);
    if (m[1] !== undefined) out.push({ k: 'num', v: m[1] });
    else if (m[2] !== undefined) out.push({ k: 'id', v: m[2] });
    else if (m[3] !== undefined) out.push({ k: 'str', v: m[3] });
    else out.push({ k: 'sym', v: m[4]! });
  }
  return out;
}

export function parse(src: string): Node {
  const T = tokenize(src);
  let i = 0;
  const peek = () => T[i];
  const isSym = (v: string) => T[i]?.k === 'sym' && T[i]!.v === v;
  const need = (v: string) => { if (!isSym(v)) throw new LangError(`expected "${v}"`); i++; };

  const compare = (): Node => {
    let a = sum();
    while (peek()?.k === 'sym' && ['<', '>', '<=', '>=', '==', '!='].includes(peek()!.v)) {
      const op = T[i++]!.v; a = { t: 'op', op, a, b: sum() };
    }
    return a;
  };
  const sum = (): Node => {
    let a = product();
    while (isSym('+') || isSym('-')) { const op = T[i++]!.v; a = { t: 'op', op, a, b: product() }; }
    return a;
  };
  const product = (): Node => {
    let a = unary();
    while (isSym('*') || isSym('/')) { const op = T[i++]!.v; a = { t: 'op', op, a, b: unary() }; }
    return a;
  };
  const unary = (): Node => {
    if (isSym('-')) { i++; return { t: 'neg', a: unary() }; }
    return power();
  };
  const power = (): Node => {
    const a = atom();
    if (isSym('^')) { i++; return { t: 'op', op: '^', a, b: unary() }; }
    return a;
  };
  const atom = (): Node => {
    const tok = T[i++];
    if (!tok) throw new LangError('ended too early');
    if (tok.k === 'num') return { t: 'num', v: Rat.of(tok.v) };
    if (tok.k === 'str') return { t: 'str', v: tok.v };
    if (tok.k === 'id') {
      if (!isSym('(')) return { t: 'var', v: tok.v };
      i++;
      const args: Node[] = [];
      if (!isSym(')')) do args.push(compare()); while (isSym(',') && ++i);
      need(')');
      if (!Object.hasOwn(FUNCTIONS, tok.v) && tok.v !== 'if') throw new LangError(`unknown function ${tok.v}()`);
      return { t: 'call', f: tok.v, args };
    }
    if (tok.v === '(') { const a = compare(); need(')'); return a; }
    throw new LangError(`unexpected "${tok.v}"`);
  };
  const root = compare();
  if (i < T.length) throw new LangError(`unexpected "${T[i]!.v}"`);
  return root;
}

const num = (v: Value | undefined): Rat => {
  if (!(v instanceof Rat)) throw new LangError('expected a number');
  return v;
};
const whole = (v: Value | undefined): bigint => {
  const r = num(v);
  if (!r.isInt()) throw new LangError('expected a whole number');
  return r.n;
};
const abs = (x: bigint) => (x < 0n ? -x : x);
const floorDiv = (n: bigint, d: bigint) => (n >= 0n || n % d === 0n ? n / d : n / d - 1n);
const digits = (v: Value | undefined) => abs(whole(v)).toString();
const truth = (b: boolean) => new Rat(b ? 1n : 0n);

/** Digits after the point, as a child sees them written: 0.45 gives "45". Only finite decimals. */
function decimalDigits(r: Rat): string {
  let k = 0n;
  while (k <= 12n) {
    if (10n ** k % r.d === 0n) {
      const s = ((abs(r.n) * 10n ** k) / r.d).toString().padStart(Number(k) + 1, '0');
      return k === 0n ? '' : s.slice(-Number(k));
    }
    k++;
  }
  throw new LangError('not a finite decimal');
}

export const FUNCTIONS: Record<string, (a: Value[]) => Value> = {
  gcd: (a) => new Rat(a.map(whole).reduce((x, y) => bgcd(abs(x), abs(y)))),
  lcm: (a) => new Rat(a.map(whole).reduce((x, y) => (x === 0n || y === 0n ? 0n : abs(x * y) / bgcd(abs(x), abs(y))))),
  min: (a) => a.map(num).reduce((x, y) => (x.cmp(y) <= 0 ? x : y)),
  max: (a) => a.map(num).reduce((x, y) => (x.cmp(y) >= 0 ? x : y)),
  abs: (a) => { const r = num(a[0]); return r.n < 0n ? r.neg() : r; },
  floor: (a) => { const r = num(a[0]); return new Rat(floorDiv(r.n, r.d)); },
  ceil: (a) => { const r = num(a[0]); return new Rat(-floorDiv(-r.n, r.d)); },
  round: (a) => { const r = num(a[0]).add(new Rat(1n, 2n)); return new Rat(floorDiv(r.n, r.d)); },
  mod: (a) => { const x = whole(a[0]), y = whole(a[1]); if (y === 0n) throw new LangError('mod by zero'); return new Rat(((x % y) + y) % y); },
  /** "left", "right" or "equal": the answer to "which is bigger?" */
  bigger: (a) => { const c = num(a[0]).cmp(num(a[1])); return c > 0 ? 'left' : c < 0 ? 'right' : 'equal'; },
  /** Decimal part read as a whole number: 0.45 gives 45, 0.6 gives 6. */
  tail: (a) => new Rat(BigInt(decimalDigits(num(a[0])) || '0')),
  places: (a) => new Rat(BigInt(decimalDigits(num(a[0])).length)),
  /** Cross out the first digit that top and bottom share: cancel(16, 64) gives 1/4. */
  cancel: (a) => {
    const n = digits(a[0]), d = digits(a[1]);
    for (const c of new Set(n)) if (d.includes(c)) {
      const n2 = n.replace(c, ''), d2 = d.replace(c, '');
      if (n2 && d2 && BigInt(d2) !== 0n) return new Rat(BigInt(n2), BigInt(d2));
    }
    throw new LangError('no shared digit to cross out');
  },
};

const MAX_BITS = 256;

export function evaluate(node: Node, env: Env, depth = 0): Value {
  if (depth > 60) throw new LangError('method is too deep');
  const go = (n: Node) => evaluate(n, env, depth + 1);
  switch (node.t) {
    case 'num': case 'str': return node.v;
    case 'var': {
      const v = Object.hasOwn(env, node.v) ? env[node.v] : undefined;
      if (!v) throw new LangError(`unknown slot ${node.v}`);
      return v;
    }
    case 'neg': return num(go(node.a)).neg();
    case 'call':
      if (node.f === 'if') {
        if (node.args.length !== 3) throw new LangError('if() needs three parts');
        return num(go(node.args[0]!)).n !== 0n ? go(node.args[1]!) : go(node.args[2]!);
      }
      return FUNCTIONS[node.f]!(node.args.map(go));
    case 'op': {
      const x = go(node.a), y = go(node.b);
      if (node.op === '==') return truth(sameValue(x, y));
      if (node.op === '!=') return truth(!sameValue(x, y));
      const a = num(x), b = num(y);
      switch (node.op) {
        case '+': return a.add(b);
        case '-': return a.sub(b);
        case '*': return limit(a.mul(b));
        case '/': return limit(a.div(b));
        case '<': return truth(a.cmp(b) < 0);
        case '>': return truth(a.cmp(b) > 0);
        case '<=': return truth(a.cmp(b) <= 0);
        case '>=': return truth(a.cmp(b) >= 0);
        case '^': {
          const e = whole(b);
          if (abs(e) > 20n) throw new LangError('power is too big');
          let r = new Rat(1n);
          for (let k = 0n; k < abs(e); k++) r = limit(r.mul(a));
          return e < 0n ? new Rat(1n).div(r) : r;
        }
      }
      throw new LangError(`unknown operator ${node.op}`);
    }
  }
}
function limit(r: Rat): Rat {
  if (r.n.toString(2).length > MAX_BITS || r.d.toString(2).length > MAX_BITS) throw new LangError('number is too big');
  return r;
}
export const sameValue = (a: Value, b: Value) => (a instanceof Rat && b instanceof Rat ? a.eq(b) : a === b);

const cache = new Map<string, Node>();
export function run(src: string, env: Env): Value {
  let n = cache.get(src);
  if (!n) { n = parse(src); if (cache.size > 500) cache.clear(); cache.set(src, n); }
  return evaluate(n, env);
}
/** null means the method gets stuck on these numbers. */
export function tryRun(src: string, env: Env): Value | null {
  try { return run(src, env); } catch { return null; }
}
