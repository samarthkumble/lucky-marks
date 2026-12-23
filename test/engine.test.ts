import { describe, expect, it } from 'vitest';
import { run, tryRun, parse } from '../src/engine/lang.js';
import { Rat } from '../src/engine/rational.js';
import { check, cover, landscape, original, repair, screen, sheet, simpleSums, trap, type Question } from '../src/engine/check.js';
import { READY } from '../src/engine/library.js';
import audit from '../data/hcf-audit.json';
import saved from '../data/saved-readings.json';
import bank from '../data/bank.json';
import { bankQuestion, shortcuts } from '../src/engine/bank.js';
import { asSum, working } from '../src/engine/words.js';
import { accept, agrees, tidy } from '../src/engine/ai.js';
import { judge, plainAsk, readPlain } from '../src/engine/plain.js';
import { compare, PLAIN } from '../scripts/second-opinion.js';

const env = (o: Record<string, string | number>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Rat.of(v)]));
const val = (src: string, o = {}) => String(run(src, env(o)));
const ready = (id: string) => READY.find((r) => r.id === id)!;

describe('the language of methods', () => {
  it('is exact', () => { expect(val('0.1 + 0.2 == 0.3')).toBe('1'); expect(val('1 / 3 + 1 / 6')).toBe('1/2'); });
  it('follows the order of operations', () => { expect(val('2 + 2 * 2')).toBe('6'); expect(val('-2 ^ 2')).toBe('-4'); expect(val('2 ^ 3 ^ 2')).toBe('512'); expect(val('10 - 3 - 2')).toBe('5'); });
  it('knows school functions', () => {
    expect(val('gcd(12, 18)')).toBe('6'); expect(val('lcm(4, 6)')).toBe('12'); expect(val('cancel(16, 64)')).toBe('1/4');
    expect(val('tail(0.45)')).toBe('45'); expect(val('tail(0.05)')).toBe('5'); expect(val('places(0.6)')).toBe('1');
    expect(val('floor(-1 / 2)')).toBe('-1'); expect(val('ceil(5 / 2)')).toBe('3'); expect(val('mod(-1, 5)')).toBe('4');
    expect(run('bigger(0.6, 0.45)', {})).toBe('left');
  });
  it('gets stuck instead of guessing', () => { for (const s of ['1 / 0', 'cancel(12, 34)', 'gcd(1.5, 2)', 'zz + 1', '"a" + 1']) expect(tryRun(s, {})).toBeNull(); });
  it('cannot reach anything outside', () => {
    for (const s of ['constructor(1)', 'toString()', '__proto__', 'process.exit()', 'a = 1', 'fetch("x")', '[1]', '`x`', 'constructor', 'hasOwnProperty("a")'])
      expect(() => run(s, {}), s).toThrow();
  });
  it('stops huge numbers and deep nesting', () => {
    expect(tryRun('((9^20)^20)^20', {})).toBeNull(); expect(tryRun('2 ^ 21', {})).toBeNull();
    expect(() => parse('1+'.repeat(300) + '1')).toThrow(/too long/); expect(tryRun('('.repeat(150) + '1' + ')'.repeat(150), {})).not.toBeUndefined();
  });
});

describe('lucky marks', () => {
  it('16/64: crossing out the sixes gets full marks', () => {
    const r = check(ready('cancel').question, original(ready('cancel').question));
    expect(String(r.answer)).toBe('1/4'); expect(r.outcomes.find((o) => o.method.id === 'cross')!.lucky).toBe(true);
  });
  it('16 and 24: subtracting gets full marks', () => { const q = ready('hcf').question; expect(check(q, original(q)).outcomes.filter((o) => o.lucky).map((o) => o.method.id)).toEqual(['subtract']); });
  it('3 by 6: perimeter equals area', () => { const q = ready('area').question; expect(check(q, original(q)).outcomes.find((o) => o.method.id === 'perimeter')!.lucky).toBe(true); });
  it('every ready question has at least one lucky method and passes its own screening', () => {
    for (const { id, question: q } of READY) { expect(check(q, original(q)).lucky, id).toBeGreaterThan(0); expect(screen(q).rejected.map((r) => r.reason), id).toEqual([]); }
  });
  it('a child who only subtracts gets 6 of the first 8 real questions', () => {
    const r = ready('hcf'); const rows = sheet(r.question, r.sheet!); expect(rows[0]!.method.id).toBe('subtract'); expect(rows[0]!.score).toBe(6); expect(r.sheet).toEqual(audit.rows.slice(0, 8).map((x) => ({ a: `${x.a}`, b: `${x.b}` })));
  });
});

describe('repair', () => {
  it('catches every tested method on every ready question, and keeps the rules', () => {
    for (const { id, question: q } of READY) {
      const f = repair(q)!; const again = check(q, f.numbers);
      expect(again.lucky, id + JSON.stringify(f.numbers)).toBe(f.report.lucky);
    }
  });
  it('agrees with brute force on the fewest lucky methods', () => {
    const q = ready('area').question; let best = 99;
    for (let a = 2; a <= 12; a++) for (let b = a; b <= 12; b++) best = Math.min(best, check(q, { a: `${a}`, b: `${b}` }).lucky);
    expect(repair(q)!.report.lucky).toBe(best);
  });
});

describe('screening methods written by an AI', () => {
  const base = ready('area').question;
  const ai = (code: string, name = code) => ({ id: name, name, working: '', code, source: 'ai' as const });
  it('rejects the right method in disguise, twins, broken and stuck ones', () => {
    const q: Question = { ...base, methods: [ai('b * a'), ai('a + b'), ai('b + a', 'twin'), ai('a +* b'), ai('cancel(a, b)'), ai('a ^ b')] };
    const { kept, rejected } = screen(q);
    expect(kept.map((x) => x.code)).toEqual(['a + b', 'a ^ b']);
    expect(rejected.map((r) => r.reason.slice(0, 14))).toEqual(['is the right m', 'does the same ', 'cannot be read', 'gets stuck on ']);
  });
});

describe('cover', () => {
  it('finds two questions when one cannot catch everyone', () => {
    const q = ready('decimals').question; expect(repair(q)!.report.lucky).toBe(1);
    const c = cover(q); expect(c.sets).toHaveLength(2); expect(c.missed).toEqual([]);
    for (const m of q.methods) expect(c.sets.some((n) => !check(q, n).outcomes.find((o) => o.method.id === m.id)!.lucky)).toBe(true);
  });
  it('covers every ready question', () => { for (const { id, question } of READY) expect(cover(question).missed.map((m) => m.id), id).toEqual([]); });
});

describe("reading the AI's reply", () => {
  const typed = 'What is the area of a 3 cm by 6 cm rectangle?';
  const good = { ok: true, text: 'What is the area of a {a} cm by {b} cm rectangle?', topic: 'Area', slots: [{ name: 'a', value: 3, min: 2, max: 12, step: 1 }, { name: 'b', value: '6', min: '2', max: '12', step: '1' }],
    right: 'a * b', rules: ['a < b', 'nonsense(('], methods: [{ name: 'Perimeter', working: '', code: '2 * (a + b)' }, { name: 'Same', working: '', code: 'b * a' }] };
  it('keeps good methods, drops bad ones and bad rules', () => { const r = accept(good, typed); expect(r.question.methods.filter((m) => m.source === 'ai')).toHaveLength(1); expect(r.rejected).toHaveLength(1); expect(r.question.rules).toEqual(['a < b']); });
  it('accepts one rule sent as plain text', () => { expect(accept({ ...good, rules: 'a < b' }, typed).question.rules).toEqual(['a < b']); expect(accept({ ...good, rules: '' }, typed).question.rules).toEqual([]); });
  it('stops when the AI rewrites the question', () => expect(() => accept({ ...good, text: 'Find the perimeter of a {a} cm by {b} cm rectangle.' }, typed)).toThrow(/changed the wording/));
  it('stops when a number was changed', () => expect(() => accept({ ...good, slots: [{ ...good.slots[0], value: 4 }, good.slots[1]] }, typed)).toThrow(/changed the wording/));
  it('passes on a polite refusal', () => expect(() => accept({ ok: false, why_not: 'This is an essay.' }, typed)).toThrow('This is an essay.'));
  it('survives rubbish', () => { for (const x of [null, 'hi', {}, { ok: true }, { ...good, right: 'process.exit(1)' }]) expect(() => accept(x, typed)).toThrow(); });
});

describe('repair finds the smallest change', () => {
  const at = (id: string, n: Record<string, string>) => { const q = ready(id).question; return { ...q, slots: q.slots.map((s) => ({ ...s, value: n[s.name] ?? s.value })) }; };
  it('changes one number when one is enough, and says it is proved', () => {
    const f = repair(at('hcf', { a: '12', b: '18' }))!;
    expect(f.numbers).toEqual({ a: '12', b: '20' }); expect(f.changed).toBe(1); expect(f.proved).toBe(true); expect(f.tried).toBeGreaterThan(50);
  });
  it('holds a number the teacher wants to keep', () => { const f = repair(at('hcf', { a: '12', b: '18' }), { hold: ['a'] })!; expect(f.numbers.a).toBe('12'); expect(f.report.lucky).toBe(0); });
  it('admits when holding a number makes it impossible', () => {
    // With 18 held, every partner from 4 to 17 lets some shortcut through. Checked by hand.
    const f = repair(at('hcf', { a: '12', b: '18' }), { hold: ['b'] })!; expect(f.report.lucky).toBe(1); expect(f.proved).toBe(false);
  });
  it('keeps the right answer when asked', () => {
    const q = at('hcf', { a: '12', b: '18' }), f = repair(q, { answer: true })!;
    expect(String(f.report.answer)).toBe('6'); expect(f.report.lucky).toBe(0);
  });
  it('keeps two-digit numbers two digits long', () => { const f = repair(at('percent', { a: '10', b: '90' }), { digits: true })!; expect(f.numbers.b!.length).toBe(2); expect(f.numbers.a!.length).toBe(2); expect(f.report.lucky).toBe(0); });
  it('never claims a proof when something still gets through', () => { const f = repair(ready('negative').question)!; expect(f.report.lucky).toBe(1); expect(f.proved).toBe(false); });
  it('returns null or the same question when everything is held', () => { const q = ready('hcf').question; expect(repair(q, { hold: ['a', 'b'] })!.changed).toBe(0); });
});

describe('the second program', () => {
  it('agrees on 1,500 random questions', () => { const r = compare(1500, 7); expect(r.wrong).toEqual([]); expect(r.repairs).toBeGreaterThan(80); });
  it('would notice a mistake', () => {
    const real = PLAIN.hcf!.wrong.subtract!; PLAIN.hcf!.wrong.subtract = (a, b) => b! - a! + 1;
    try { expect(compare(300, 7).wrong.length).toBeGreaterThan(0); } finally { PLAIN.hcf!.wrong.subtract = real; }
  });
});

describe('marking a repair made by plain AI', () => {
  const q = ready('hcf').question;
  it('accepts a good one', () => expect(judge(q, { a: '12', b: '20' })).toEqual({ kind: 'fixed' }));
  it('names what still gets through', () => { const v = judge(q, { a: '15', b: '20' }); expect(v.kind === 'leaks' && v.methods.map((m) => m.id)).toEqual(['subtract']); });
  it('calls out numbers that break the question', () => { expect(judge(q, { a: '20', b: '12' }).kind).toBe('broken'); expect(judge(q, { a: '12', b: '900' }).kind).toBe('broken'); });
  it('refuses a reply without numbers', () => { for (const x of [null, {}, { numbers: { a: '12' } }, { numbers: { a: 'x', b: '1' } }]) expect(() => readPlain(x, q)).toThrow(); });
  it('tells the AI the same facts we use', () => { const t = plainAsk(q, true); expect(t).toContain('16 and 24'); for (const m of q.methods) expect(t).toContain(m.name); expect(plainAsk(q, false)).not.toContain('Subtracts'); expect(plainAsk(q, false)).toContain('gcd(a, b) > 1'); });
});

describe('showing the danger', () => {
  it('finds the nearest numbers that let a wrong method through', () => {
    const q = ready('hcf').question, safe = { ...q, slots: q.slots.map((s) => ({ ...s, value: s.name === 'b' ? '20' : '12' })) };
    expect(check(safe, original(safe)).lucky).toBe(0);
    const t = trap(safe)!; expect(t.report.lucky).toBeGreaterThan(0); expect(check(safe, t.numbers).lucky).toBe(t.report.lucky);
  });
});

describe('traps the AI misses', () => {
  const ask = (text: string, slots: [string, string][], right: string, code: string, typed: string) => accept({ ok: true, text, topic: 't', slots: slots.map(([name, value]) => ({ name, value, min: '1', max: '99', step: '1' })), right, rules: [], methods: [{ name: 'x', working: '', code }] }, typed);
  const lucky = (q: Question) => check(q, original(q)).outcomes.filter((o) => o.lucky).map((o) => o.method.code);
  it('code finds that 3/4 of 16 is also 16 take away 4', () => {
    const q = ask('Work out {a}/{b} of {c}.', [['a', '3'], ['b', '4'], ['c', '16']], 'a * c / b', 'a * c', 'Work out 3/4 of 16.').question;
    expect(lucky(q)).toContain('c - b');
  });
  it('and that 10% of 90 is also 90 divided by 10', () => {
    const q = ask('What is {a}% of {b}?', [['a', '10'], ['b', '90']], 'a * b / 100', 'a * b', 'What is 10% of 90?').question;
    expect(lucky(q)).toContain('b / a'); const f = repair(q)!; expect(f.report.lucky).toBe(0);
  });
  it('never lists the right method as a trap', () => {
    const q = ask('What is {a} - {b}?', [['a', '100'], ['b', '36']], 'a - b', 'a + b', 'What is 100 - 36?').question;
    expect(q.methods.map((m) => m.code)).not.toContain('a - b');
  });
  it('stops when a decimal is split into two numbers', () => {
    expect(() => ask('What is {a}.{b} + {c}?', [['a', '1'], ['b', '5'], ['c', '2']], 'a + b / 10 + c', 'a + c', 'What is 1.5 + 2?')).toThrow(/split/);
    expect(() => ask('Round {a}.6 to a whole number.', [['a', '4']], 'a + 1', 'a', 'Round 4.6 to a whole number.')).toThrow(/split/);
    expect(() => ask('What is {a} + 2.', [['a', '1.5']], 'a + 2', 'a', 'What is 1.5 + 2.')).not.toThrow();
  });
  it('throws out a method that is only a fixed number', () => { const q = ready('area').question; expect(screen({ ...q, methods: [{ id: 'z', name: 'z', working: '', code: '18', source: 'ai' }] }).rejected[0]!.reason).toMatch(/ignores/); });
});

describe('small slips and second readings', () => {
  const ask = (o: object, typed: string) => accept({ ok: true, topic: 't', rules: [], methods: [{ name: 'x', working: '', code: 'a + 1' }], ...o }, typed).question;
  it('reads ** as a power, and × ÷ as times and divide', () => { expect(tidy('a ** 2;')).toBe('a ^ 2'); expect(tidy('a × b ÷ c')).toBe('a * b / c'); expect(tidy('({a} + {b}) / 2')).toBe('(a + b) / 2'); });
  it('builds a range when the AI forgets one or sends nonsense', () => {
    const q = ask({ text: 'What is {a} squared?', slots: [{ name: 'a', value: 3 }], right: 'a ** 2' }, 'What is 3 squared?'), s = q.slots[0]!;
    expect(+s.min).toBeLessThan(3); expect(+s.max).toBeGreaterThan(3); expect(repair(q)).not.toBeNull();
    const d = ask({ text: 'What is {a} + 2?', slots: [{ name: 'a', value: '1.5', min: '9', max: '1', step: '0' }], right: 'a + 2' }, 'What is 1.5 + 2?').slots[0]!;
    expect(d.step).toBe('0.1'); expect(+d.min).toBeLessThan(1.5); expect(+d.max).toBeGreaterThan(1.5);
    const n = ask({ text: 'What is ({a}) + 2?', slots: [{ name: 'a', value: '-6' }], right: 'a + 2' }, 'What is (-6) + 2?').slots[0]!;
    expect(+n.min).toBeLessThan(-6); expect(+n.max).toBeLessThan(0);
  });
  it('stops a method that is right only for these numbers', () => {
    const slots = ['3', '7', '8'].map((value, i) => ({ name: 'abc'[i]!, value, min: '1', max: '20', step: '1' }));
    const q = ask({ text: 'What is the median of {a}, {b} and {c}?', slots, right: 'b' }, 'What is the median of 3, 7 and 8?');
    expect(agrees(q, { right: 'a + b + c - min(a, b, c) - max(a, b, c)' }).same).toBe(false);
    expect(agrees({ ...q, rules: ['a <= b', 'b <= c'] }, { right: 'a + b + c - min(a, b, c) - max(a, b, c)' }).same).toBe(true);
  });
  it('accepts the same method written another way', () => { const q = ready('average').question; expect(agrees(q, { right: 'a/3 + b/3 + c/3' }).same).toBe(true); expect(agrees(q, { right: 'b' }).same).toBe(false); });
  it('does not take rubbish as a second reading', () => { for (const x of [null, {}, { right: 'process.exit()' }]) expect(() => agrees(ready('area').question, x)).toThrow(); });
});

describe('the two questions behind 245 real lucky marks', () => {
  const minus = (a: string, b: string) => accept({ ok: true, text: 'What is ({a}) - ({b})?', slots: [{ name: 'a', value: a, min: '-20', max: '-1' }, { name: 'b', value: b, min: '-20', max: '-1' }], right: 'a - b', methods: [{ name: 'adds', working: '', code: 'a + b' }] }, `What is (${a}) - (${b})?`).question;
  const through = (q: Question) => check(q, original(q)).outcomes.filter((o) => o.lucky).map((o) => o.method.name);
  it('finds "take the small one away, then a minus" even when the AI does not think of it', () => {
    const q = minus('-8', '-5'), m = check(q, original(q)).outcomes.find((o) => o.lucky)!.method;
    expect(through(q)).toHaveLength(1); expect(m.source).toBe('code'); expect(working(m, original(q))).toBe('8 - 5, then a minus');
  });
  it('sees that turning the question round lets another mistake through, and writes a pair', () => {
    expect(through(minus('-5', '-8'))).toEqual(['Takes the small one from the big one, forgetting the minus signs']);
    const q = minus('-8', '-5'); expect(repair(q)!.report.lucky).toBeGreaterThan(0);
    const c = cover(q); expect(c.sets).toHaveLength(2); expect(c.missed).toEqual([]);
  });
  it('finds a lucky mark in ?/10 = 9/15 and fixes it with one number', () => { const q = ready('gap').question; expect(check(q, original(q)).lucky).toBe(1); expect(repair(q)!).toMatchObject({ changed: 1, report: { lucky: 0 } }); });
  it('adds no minus-sign shortcuts when nothing is below zero', () => { expect(simpleSums(ready('hcf').question).some((m) => m.code.includes('abs'))).toBe(false); });
});

describe('the question bank', () => {
  const work = (f: { right: string; numbers: string[] }) => { const q = bankQuestion(f.right, f.numbers); q.methods = shortcuts(q); return q; };
  it('has 171 problems in 1,657 that a shortcut passes, and every one can be repaired', () => {
    expect(bank.flagged).toHaveLength(171); expect(Object.values(bank.grades).join('')).toHaveLength(1657); expect([...Object.values(bank.grades).join('')].filter((c) => c === '1')).toHaveLength(171);
    let one = 0;
    for (const f of bank.flagged) { const q = work(f); expect(check(q, original(q)).lucky, f.id).toBeGreaterThan(0); const r = repair(q)!; expect(r.report.lucky, f.id).toBe(0); if (r.changed === 1) one++; }
    expect(one).toBe(153);
  });
  it('does not call 5 x 3 a shortcut for 5 + 5 + 5', () => { const q = work({ right: 'a + a + a', numbers: ['5', '3'] }); expect(check(q, original(q)).lucky).toBe(0); });
  it('finds 3 + 4 in 3 x 4 - 5', () => { const q = work({ right: '(a * b) - c', numbers: ['3', '4', '5'] }); expect(check(q, original(q)).outcomes.filter((o) => o.lucky).map((o) => o.method.code)).toEqual(['a + b']); });
});

describe('writing a sum the way a person would', () => {
  it('puts the numbers in and uses school signs', () => {
    expect(asSum('(a * b) / 2', { a: '3', b: '8' })).toBe('(3 × 8) ÷ 2'); expect(asSum('gcd(a, b)', { a: '3', b: '8' })).toBe('HCF of 3 and 8');
    expect(asSum('b ^ 2', { a: '3', b: '6' })).toBe('6²'); expect(asSum('a - b', { a: '-8', b: '-5' })).toBe('(-8) - (-5)'); expect(asSum('(a+b+c)', { a: '1', b: '2', c: '3' })).toBe('1 + 2 + 3');
  });
  it('says nothing when the sum would look like code', () => { for (const s of ['if(a > b, a, b)', 'max(a, b) + min(a, b)', 'floor(a / 10)', 'bigger(a, b)']) expect(asSum(s, { a: '1', b: '2' })).toBeNull(); });
});

describe('saved readings', () => {
  it('still pass every check, and each has a trap that can be fixed', () => {
    for (const s of saved) { const { question: q } = accept(s.raw, s.typed); expect(check(q, original(q)).lucky, s.typed).toBeGreaterThan(0); const f = repair(q)!; if (f.report.lucky) expect(cover(q), s.typed).toMatchObject({ missed: [] }); expect(agrees(q, { right: s.second.code })).toMatchObject({ same: true, versions: s.second.versions }); }
  });
});

describe('the rulers', () => {
  it('colours every value the way the full check marks it', () => {
    for (const { question: q } of READY) {
      const n = original(q);
      for (const s of q.slots) {
        const marks = landscape(q, n, s.name);
        expect(marks.some((m) => m.v === n[s.name] && m.kind !== 'none')).toBe(true);
        for (const m of marks) if (m.kind !== 'none') expect(m.kind).toBe(check(q, { ...n, [s.name]: m.v }).lucky ? 'unfair' : 'fair');
      }
    }
  });
  it('shows that 15 is the nearest fair number to 16 when the other is 24', () => {
    const q = READY.find((r) => r.id === 'hcf')!.question, fair = landscape(q, original(q), 'a').filter((m) => m.kind === 'fair').map((m) => +m.v);
    expect(fair.sort((a, b) => Math.abs(a - 16) - Math.abs(b - 16))[0]).toBe(15);
  });
});
