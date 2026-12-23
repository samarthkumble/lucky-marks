import { READY } from '../src/engine/library.js'; import { check, original, repair, show, sheet } from '../src/engine/check.js';
for (const { id, question: q, sheet: sh } of READY) { const t=performance.now(); const a = check(q, original(q)), f = repair(q)!;
 console.log(`\n${id} ${JSON.stringify(original(q))} = ${show(a.answer)} lucky ${a.lucky}/${q.methods.length} -> ${JSON.stringify(f.numbers)} = ${show(f.report.answer)} lucky ${f.report.lucky} apart ${f.tellsApart} changed ${f.changed} ${(performance.now()-t).toFixed(0)}ms`);
 f.report.outcomes.forEach((o, i) => console.log('   ', a.outcomes[i]!.lucky ? 'LUCKY' : '     ', show(a.outcomes[i]!.answer), '->', show(o.answer), '|', o.method.name));
 if (sh) console.log('   sheet', sheet(q, sh).map((r) => `${r.method.id} ${r.score}/${sh.length}`).join(', ')); }
