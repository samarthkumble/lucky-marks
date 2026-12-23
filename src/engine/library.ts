/** Ten ready topics. The wrong methods are shortcuts we wrote down, some from research on children's mistakes. They are not a full list. */
import type { Method, Question } from './check.js';

const m = (id: string, name: string, working: string, code: string): Method => ({ id, name, working, code, source: 'library' });
const s = (name: string, value: number | string, min: number | string, max: number | string, step: number | string = 1) =>
  ({ name, value: String(value), min: String(min), max: String(max), step: String(step) });

export interface Ready { id: string; title: string; question: Question; sheet?: Record<string, string>[] }
const pairs = (k: [string, string], ...v: (number | string)[][]) => v.map(([a, b]) => ({ [k[0]]: String(a), [k[1]]: String(b) }));

export const READY: Ready[] = [
  {
    id: 'hcf', title: 'Highest common factor',
    question: {
      topic: 'Highest common factor', text: 'What is the highest common factor of {a} and {b}?',
      slots: [s('a', 16, 4, 60), s('b', 24, 4, 60)], right: 'gcd(a, b)', rules: ['a < b', 'gcd(a, b) > 1'],
      methods: [
        m('subtract', 'Subtracts the numbers', '{b} - {a}', 'b - a'),
        m('smaller', 'Writes the smaller number', 'It must fit into {a}', 'min(a, b)'),
        m('lcm', 'Finds the lowest common multiple', 'First number in both tables', 'lcm(a, b)'),
        m('divide', 'Divides and drops the rest', '{b} ÷ {a}', 'floor(b / a)'),
        m('two', 'Stops at the first factor, 2', 'Both are even, so 2', 'if(mod(a, 2) + mod(b, 2) == 0, 2, 1)'),
      ],
    },
    // The number pairs of the first eight such problems in ASDiv, in the order they appear.
    sheet: pairs(['a', 'b'], [12, 16], [12, 18], [10, 15], [12, 15], [7, 14], [9, 15], [9, 18], [12, 20]),
  },
  {
    id: 'cancel', title: 'Simplify a fraction',
    question: {
      topic: 'Simplifying fractions', text: 'Simplify {a}/{b}.',
      slots: [s('a', 16, 10, 98), s('b', 64, 10, 98)], right: 'a / b', rules: ['a < b', 'gcd(a, b) > 1', 'mod(a, 10) > 0', 'mod(b, 10) > 0'],
      methods: [
        m('cross', 'Crosses out the digit they share', 'Cross out the same digit', 'cancel(a, b)'),
        m('halve', 'Halves the top only', '{a} ÷ 2 over {b}', '(a / 2) / b'),
        m('takeaway', 'Takes the same amount off top and bottom', '({a} - 1) / ({b} - 1)', '(a - 1) / (b - 1)'),
      ],
    },
    sheet: pairs(['a', 'b'], [16, 64], [19, 95], [26, 65], [49, 98]),
  },
  {
    id: 'area', title: 'Area of a rectangle',
    question: {
      topic: 'Area', text: 'A rectangle is {a} cm wide and {b} cm long. What is its area in square cm?',
      slots: [s('a', 3, 2, 12), s('b', 6, 2, 12)], right: 'a * b', rules: ['a <= b'],
      methods: [
        m('perimeter', 'Finds the perimeter', '{a} + {b} + {a} + {b}', '2 * (a + b)'),
        m('add', 'Adds the sides', '{a} + {b}', 'a + b'),
        m('square', 'Squares the longer side', '{b} × {b}', 'b * b'),
        m('half', 'Uses the triangle rule', '{a} × {b} ÷ 2', 'a * b / 2'),
      ],
    },
    sheet: pairs(['a', 'b'], [3, 6], [4, 4], [5, 8], [2, 7]),
  },
  {
    id: 'decimals', title: 'Which decimal is bigger?',
    question: {
      topic: 'Comparing decimals', text: 'Which is bigger, {a} or {b}?',
      slots: [s('a', '0.6', '0.1', '0.9', '0.1'), s('b', '0.45', '0.01', '0.99', '0.01')], right: 'bigger(a, b)', rules: ['a != b'],
      methods: [
        m('whole', 'Reads the part after the point as a whole number', '{a} or {b}: compares what is after the point', 'bigger(tail(a), tail(b))'),
        m('longer', 'Thinks more digits means bigger', 'Counts the digits', 'bigger(places(a), places(b))'),
        m('shorter', 'Thinks fewer digits means bigger', 'Tenths beat hundredths', 'bigger(places(b), places(a))'),
      ],
    },
    sheet: pairs(['a', 'b'], ['0.3', '0.72'], ['0.4', '0.55'], ['0.1', '0.38'], ['0.6', '0.95'], ['0.2', '0.27']),
  },
  {
    id: 'fractions', title: 'Which fraction is bigger?',
    question: {
      topic: 'Comparing fractions', text: 'Which is bigger, {a}/{b} or {c}/{d}?',
      slots: [s('a', 3, 1, 11), s('b', 4, 2, 12), s('c', 2, 1, 11), s('d', 5, 2, 12)], right: 'bigger(a / b, c / d)', rules: ['a < b', 'c < d', 'a / b != c / d', 'b != d'],
      methods: [
        m('top', 'Looks only at the tops', '{a} or {c}?', 'bigger(a, c)'),
        m('bottom', 'Thinks a smaller bottom always wins', '{b} or {d}?', 'bigger(d, b)'),
        m('gap', 'Compares the gaps to one whole', '{b} - {a} and {d} - {c}', 'bigger(d - c, b - a)'),
        m('digits', 'Picks the bigger-looking numbers', '{a} + {b} and {c} + {d}', 'bigger(a + b, c + d)'),
      ],
    },
  },
  {
    id: 'square', title: 'Squares',
    question: {
      topic: 'Powers', text: 'If x = {a}, what is x² + x?',
      slots: [s('a', 2, 1, 12)], right: 'a ^ 2 + a', rules: [],
      methods: [
        m('double', 'Doubles instead of squaring', '{a} × 2 + {a}', '2 * a + a'),
        m('cube', 'Adds the powers', 'x² + x = x³', 'a ^ 3'),
        m('four', 'Writes 2 for every square', '2 + {a}', '2 + a'),
      ],
    },
  },
  {
    id: 'negative', title: 'Negative numbers',
    question: {
      topic: 'Subtracting negatives', text: 'What is ({a}) - ({b})?',
      slots: [s('a', -8, -20, -1), s('b', -5, -20, -1)], right: 'a - b', rules: ['a != b'],
      methods: [
        m('minus', 'Subtracts, then puts a minus in front', 'Take the small one from the big one, keep the minus', '-(max(abs(a), abs(b)) - min(abs(a), abs(b)))'),
        m('ignore', 'Forgets the minus signs', 'Big one take away small one', 'max(abs(a), abs(b)) - min(abs(a), abs(b))'),
        m('addboth', 'Adds them and keeps the minus', '{a} and {b} together', 'a + b'),
      ],
    },
    sheet: pairs(['a', 'b'], [-8, -5], [-9, -2], [-7, -3], [-12, -4], [-10, -6]),
  },
  {
    id: 'gap', title: 'Equal fractions',
    question: {
      topic: 'Equivalent fractions', text: 'What goes on top of {b} to make a fraction equal to {c}/{d}?',
      slots: [s('b', 10, 2, 40), s('c', 9, 1, 30), s('d', 15, 2, 40)], right: 'c * b / d', rules: ['c < d', 'b != d', 'mod(c * b, d) == 0'],
      methods: [
        m('across', 'Subtracts the top from the bottom', '{d} - {c}', 'd - c'),
        m('samegap', 'Takes the same amount off both', '{d} to {b}, do the same to {c}', 'c + b - d'),
        m('copy', 'Copies the top', 'Same top, {c}', 'c'),
        m('bottoms', 'Uses the gap between the bottoms', '{b} and {d}', 'abs(d - b)'),
      ],
    },
  },
  {
    id: 'average', title: 'Average',
    question: {
      topic: 'Mean', text: 'What is the average of {a}, {b} and {c}?',
      slots: [s('a', 4, 1, 30), s('b', 6, 1, 30), s('c', 8, 1, 30)], right: '(a + b + c) / 3', rules: ['a < b', 'b < c', 'mod(a + b + c, 3) == 0'],
      methods: [
        m('middle', 'Picks the middle number', 'Middle of {a}, {b}, {c}', 'b'),
        m('ends', 'Halfway between the ends', '({a} + {c}) ÷ 2', '(a + c) / 2'),
        m('total', 'Adds and stops', '{a} + {b} + {c}', 'a + b + c'),
        m('two', 'Divides by 2', '({a} + {b} + {c}) ÷ 2', '(a + b + c) / 2'),
      ],
    },
  },
  {
    id: 'percent', title: 'Percentages',
    question: {
      topic: 'Percentage of an amount', text: 'What is {a}% of {b}?',
      slots: [s('a', 10, 5, 95, 5), s('b', 90, 10, 200, 10)], right: 'a * b / 100', rules: [],
      methods: [
        m('divide', 'Divides by the percentage', '{b} ÷ {a}', 'b / a'),
        m('take', 'Takes the percentage away', '{b} - {a}', 'b - a'),
        m('ten', 'Always divides by 10', '{b} ÷ 10', 'b / 10'),
        m('half', 'Thinks it means half', 'Half of {b}', 'b / 2'),
      ],
    },
    sheet: pairs(['a', 'b'], [10, 90], [10, 50], [10, 120], [20, 50], [50, 80]),
  },
];
