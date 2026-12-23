/** Exact fractions, so 0.1 + 0.2 is 0.3 and no wrong method passes by a rounding accident. */
export class Rat {
  readonly n: bigint;
  readonly d: bigint;
  constructor(n: bigint, d: bigint = 1n) {
    if (d === 0n) throw new Error('division by zero');
    if (d < 0n) { n = -n; d = -d; }
    const g = bgcd(n < 0n ? -n : n, d);
    this.n = n / g;
    this.d = d / g;
  }
  static of(x: number | string): Rat {
    const m = /^(-?)(\d*)(?:\.(\d+))?$/.exec(String(x).trim());
    if (!m || (!m[2] && !m[3])) throw new Error(`not a number: ${x}`);
    const f = m[3] ?? '';
    const v = new Rat(BigInt((m[2] || '0') + f), 10n ** BigInt(f.length));
    return m[1] ? v.neg() : v;
  }
  neg() { return new Rat(-this.n, this.d); }
  add(o: Rat) { return new Rat(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o: Rat) { return this.add(o.neg()); }
  mul(o: Rat) { return new Rat(this.n * o.n, this.d * o.d); }
  div(o: Rat) { return new Rat(this.n * o.d, this.d * o.n); }
  cmp(o: Rat) { const x = this.n * o.d - o.n * this.d; return x < 0n ? -1 : x > 0n ? 1 : 0; }
  eq(o: Rat) { return this.n === o.n && this.d === o.d; }
  isInt() { return this.d === 1n; }
  toNumber() { return Number(this.n) / Number(this.d); }
  toString() { return this.d === 1n ? `${this.n}` : `${this.n}/${this.d}`; }
}
export function bgcd(a: bigint, b: bigint): bigint {
  while (b) [a, b] = [b, a % b];
  return a || 1n;
}
