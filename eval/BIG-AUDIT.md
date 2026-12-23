# The big audit: every problem we can read, not only 64

Rules written on 24 December 2026, before the first run. Results are added below, whatever they are.

**Question:** in how many real school word problems does a wrong one-step sum, or just copying a number, still give the right answer?

**Source:** ASDiv (Miao, Liang and Su, ACL 2020, CC BY-NC 4.0), 2,305 problems collected from public school sites, with a formula and an answer for each. We publish ids and numbers, not wording.

**Which problems count**
1. The formula is one calculation with numbers only (+, -, x, ÷, brackets, highest common factor or lowest common multiple), and its value is the answer given. Problems that compare two things, solve for x or round up are left out.
2. Every number in the formula must be in the question, as digits or as a word. Fixed numbers that a student has to know, such as 60 minutes, stay fixed.

**What is a shortcut**
3. Copying one number from the question, or adding, subtracting, multiplying or dividing two different numbers from it. These are the same one-step sums that Lucky Marks tries on any question.
4. It is thrown out if it always gives the right answer when the numbers change, because then it is right working.
5. "Copying" and "a wrong sum" are counted apart.

**Checks**
6. A second program, written separately in Python, must find the same problems.
7. We read 50 flagged problems, picked by a fixed random seed, and count how many are really a wrong method.
8. Chance: the same problem with each number moved at random by up to a quarter (at least 3), keeping a whole, positive answer when the real one is whole. If real problems are no luckier than that, we say so.
9. Repair: the smallest change of numbers that stops every shortcut in rule 3. We report how many could not be repaired.

---

# Results (24 December 2026)

| | |
|---|---|
| Problems in ASDiv | 2,305 |
| Problems that fit rules 1 and 2 | 1,657 |
| **A shortcut gives the right answer** | **171 (10.3%)** |
| of these, a one-step sum | 133 |
| of these, copying a number (some do both) | 66 |
| Common factor and multiple problems (HCF, LCM) | **93 of 136** |
| All other problems | **78 of 1,521, about 1 in 20** |
| Repaired | 171 of 171, 153 by changing one number |
| Time to find the repairs | about 0.6 s here, 1 to 2 s in a browser |
| Chance (rule 8) | real problems 10.3%, random numbers 12.5% |

By grade: 9 of 190, 14 of 314, 30 of 735, 16 of 188, 7 of 55 and 95 of 175. Always multiplying the two numbers gets 32 of 58 two-number LCM problems right.

**So real problems are not luckier than random numbers.** Taken together the writers did not choose badly. The point is that some questions need this check, above all those about common factors and multiples. (For HCF alone, subtracting does better than chance: 70% against 38%, see the README.)

**In about 40 of the HCF and LCM problems the quick step is right for a child who knows why:** multiplying 5 and 7 works because they share no factor. The answer alone cannot show whether the child knew. They are counted, and this note is on the page.

**The second program** (`scripts/big_audit_check.py`) uses the same problems, finds the same ones and agrees that all 171 repairs work. A reviewer wrote a third one and got the same counts.

**What we changed after the first run, and why**
1. The first run skipped every HCF and LCM problem because it read "12,18" as one number. Rule 1 includes them, so we fixed the reader. The count went from 98 to 191.
2. Reading 50 flagged problems (rule 7) showed 4 false alarms: "5 + 5 + 5" and "5 x 3" are the same right working. We fixed this kind for all problems, and stopped counting "times 1". The count went to 184.
3. Claude read all 184 and took out 4 where the shortcut is right thinking. A second reader, also an AI, then took out 8 more and found one number we had read wrongly ("one hundred ten"). One of the 8 was the example we were most proud of: 11 - 5 + 10, where 11 + 5 is a sensible way to think. All 12 are named in the script with the reason. The count is 171.
4. Six problems with a square in the formula were left out, because rule 1 does not include squares. None of them was flagged.
5. We first wrote "more than 1 in 10 real problems". That was true and misleading, because more than half are HCF and LCM problems. The page now says where they are.

**What this does not show**
- That children use these shortcuts on these problems. Some are sums that few children would try.
- That Lucky Marks can read all these problems. The right sum came with each one, so no AI was used here.
- That every repaired problem still makes a good story. A teacher should read each one.
- No person has read the flagged list yet.
