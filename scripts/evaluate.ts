/** Runs a live test from the command line and saves it.  Usage: npm run eval -- read3 https://site */
import { mkdirSync, writeFileSync } from 'node:fs';
import { plainTest } from '../src/tests/plain.js';
import { readTest } from '../src/tests/read.js';
const [kind, site = 'http://localhost:3000', name = kind] = process.argv.slice(2);
const r = kind === 'plain' ? await plainTest(site, (x) => console.log(JSON.stringify(x))) : await readTest(site, +(kind ?? 'read3').slice(4) as 1 | 2 | 3, (x) => console.log(x.ok ? 'ok  ' : 'MISS', x.ask, '|', x.got ?? x.error));
mkdirSync('eval/results', { recursive: true });
writeFileSync(`eval/results/${name}.json`, JSON.stringify(r, null, 1));
console.log(r.total);
