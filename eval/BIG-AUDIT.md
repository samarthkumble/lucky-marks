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
