# Lucky Marks

**Every test checks the student. This one checks the question.**

Take 64 real word problems whose answer is a highest common factor, like sharing two kinds of things into equal kits. Never work one out. Just subtract the small number from the big one. You score **45 out of 64**.

In an online quiz or a multiple-choice test, a child gives only the answer. Nobody sees the steps, and one right answer does not show how it was found. Only a better question can.

Some maths questions give full marks to a wrong method. Lucky Marks finds them, shows which wrong methods get through, and changes the numbers as little as it can so that they fail.

It happens to real students. In 20,964 real answers from the Eedi platform, 343 were right with wrong thinking, and [just two questions account for 71% of those](https://arxiv.org/abs/2605.23925): (-8) - (-5) and ?/10 = 9/15. Lucky Marks flags both. It writes a pair for the first and changes one number in the second.

**Try it:** https://lucky-marks.vercel.app (no login)

**Watch it:** https://youtu.be/O2b46s5ZOzs (2 min 46 s)

![The opening page: 64 real word problems marked in red pen, 45 out of 64 right with the wrong method](docs/opening.jpg)

## In one minute

1. Watch the 64 answers being marked.
2. Click the **perimeter** question. AI guesses what a child might do wrong, and code marks every guess. A child who works out the area by mistake still gets 18, and full marks. Then code changes one number.
3. Click **What is (-8) - (-5)?**, a question with 138 real right answers built on wrong thinking. One version cannot catch every mistake, so you get a pair.
4. Make a question fair yourself: slide a ruler. Red values let a wrong method through, green ones are fair.
5. Type your own question.

## What AI does and what code decides

![AI reads the question twice. Code refuses, marks and repairs](docs/how-it-works.jpg)

| Step | Who | What stops it going wrong |
|---|---|---|
| Finds the numbers, writes the right method and 4 to 6 likely wrong ones | Gemini | If it changes the wording, loses a number or splits a decimal, we stop |
| Runs every method with exact fractions | Code | Methods are written in a tiny language we made. It has no loops and cannot reach anything outside, so running what an AI wrote is safe |
| Throws out bad guesses | Code | Broken, repeated, secretly right, or ignoring the numbers |
| Tries every one-step sum with the same numbers, and the minus-sign shortcuts | Code | Catches simple traps the AI missed |
| Reads the question a second time without seeing the first reading | Gemini | Both must give the same answers on up to 600 other versions, or we stop. If the AI cannot answer twice, the page says it was read once |
| Finds the smallest change of numbers that catches every method and leaves a simple answer | Code | Tries every one-number change, then two. A second program, written separately, must agree on 10,000 random questions on every push |

## Results, good and bad

![1,657 squares, one for each real problem. 171 are red](docs/question-bank.jpg)

**A whole question bank.** We ran Lucky Marks on every ASDiv problem whose answer is one calculation: 1,657 real school word problems. In **171**, one quick step or a copied number gives the right answer: **93 of the 136** problems about common factors and multiples, and about 1 in 20 of the rest. Example: 3 packs of 4 cupcakes, 5 eaten, 7 left. So is 3 + 4. In about 40 of them the quick step is right if the child knows why, so the answer alone cannot tell you. It repaired all 171, 153 of them by changing one number, in a second or two. Random numbers would do about the same (13% against 10%), so this is not careless writing. It is a check that has to be done. A second program in Python found the same 171 and agreed with every repair. [Rules, written before the first run, and results](eval/BIG-AUDIT.md).

**The finding.** Subtracting gets 45 of 64 real word problems right (70%). One of them also has a third number; without it, 44 of 63, still 70%. Random pairs of about the same size that share a factor give 38%. Counting each pair of numbers once: 25 of 43 (58%) against 35%.

**39 faulty questions, five ways to fix them**

| Who fixed them | Fixed | A wrong method still passes | Question broken |
|---|---|---|---|
| Small AI (Gemini Flash-Lite), on its own | 12 | 22 | 5 |
| Small AI, given our list of wrong methods | 18 | 20 | 1 |
| Strong AI (ChatGPT), on its own | 29 | 10 | 0 |
| Strong AI, given our list of wrong methods | 39 | 0 | 0 |
| Lucky Marks | 39 | 0 | 0 |

Asked to fix 16/64, the small AI answered 19/95, where crossing out the nines works too. Even the strong AI left 10 of 39 faulty until we gave it our list of wrong methods; then it matched us. Lucky Marks brings the list for ten topics and checks every repair. Ours gets all 39 because it is marked by the same list it searches.

**Reading a typed question**, 20 questions each time, pass marks written first:

| Test | Handled | Wrong answers shown |
|---|---|---|
| Set 1, first run | 4 | 0 |
| Set 1, after fixes | 19 | 0 |
| Set 2, never seen | 12 | 0 |
| Set 3, never seen, after more fixes | 19 | 0 |

One of the last 19 was refused for the wrong reason, so 18 are clean. It found 5 of 7 known traps, one short of our pass mark. One it missed was in (-9) - (-4); code now tries that shortcut itself. The full story is in [the bug diary](eval/DIARY.md), the raw results are in [eval/results](eval/results), and `npm run eval -- read3 https://your-site` runs a test against your own copy.

## What a teacher said

The builder's high school maths teacher tested a highest common factor question and wrote (shared with her permission, spelling corrected): "I used your application, it's great. I tried HCF concept question and it helped me identify variable in which students won't misunderstand the method." That is one teacher, not a trial.

## What it cannot do

- "Caught" means caught among the methods we tried. Children invent others.
- A one-step sum found by code can also be the last step of right working, so a teacher should look at each one.
- It does not say how many children use each wrong method. We found no source saying that subtracting is a common mistake for this topic, so we call it a shortcut.
- It works for questions answered from their numbers: no proofs, drawings or essays.
- It has been tested on real questions and tried by one teacher. It has not been used in a class yet.
- It never sees or marks a student, and nothing you type is stored by us. Typed questions go to Google Gemini.

## Run it

```bash
npm install
npm run dev            # the page. The four examples use saved readings without a key
npm test               # 59 tests
npm run prove -- 10000 # the second program against the engine
npm run audit -- path/to/ASDiv.xml
npm run audit:all -- path/to/ASDiv.xml                                  # the whole question bank
python3 scripts/big_audit_check.py path/to/ASDiv.xml data/big-audit.json # the second count
```

To read new questions, run the `api` folder on Vercel with `GEMINI_API_KEY` set (see `.env.example`).

`src/engine` is the language, the search and the checks. `src/server` talks to Gemini. `scripts/second-opinion.ts` is the second program. `eval` holds the questions, results and diary.

## Built on

- The 64 word problems: ASDiv (Miao, Liang and Su, ACL 2020, CC BY-NC 4.0). We publish the numbers, site names and ids, not the wording.
- The idea that question writers should make this check, and the counts from real students: Imran and Bulathwela, [Catching the Correct Answer Trap](https://arxiv.org/abs/2605.23925).
- Wrong methods as code, used to study students: [MalruleLib](https://arxiv.org/abs/2601.03217).
- React, Vite, TypeScript, zod, Vercel, Google Gemini. Fonts: Lexend and Kalam.

Made by Samarth Kumble for SLAY HACKS 2026. Claude (Anthropic) helped research, write and test the code. ChatGPT was used as the strong AI in the comparison, to criticise the idea, and to draft the design direction, which we then built in code. Code: MIT.
