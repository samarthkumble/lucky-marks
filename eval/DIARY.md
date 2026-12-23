# Bug diary

Kept while building, worst news included.

- **The 23% that was unfair.** We first compared the 45 of 64 with random pairs from 4 to 60 (23%). A reviewer asked for numbers of the same size as the real ones. That gives 38%. The finding holds, but the gap is smaller than we first said.
- **4 of 20.** The first AI reading test failed because our own prompt made the AI send a rule as plain text and our check wanted a list. No wrong answer reached the screen, because the check refused everything.
- **19 of 20 was not good enough.** Reading each reply showed that 1.5 had been split into a 1 and a 5, which works for this question and breaks on the next numbers. It also showed 4 missed traps, such as 3/4 of 16 being 16 take away 4. Now a split number is refused, and code tries every one-step sum itself.
- **An unfair rival.** In the first run of plain AI against ours we marked the AI down for making the highest common factor 1, a rule it had never been told. We stopped after 9 questions, gave it the same rules we follow, and started again.
- **12 of 20 on unseen questions.** New questions, below our own pass mark. The page blamed a busy AI, but the log showed our code was refusing small slips: `**` for a power, a missing range. We now read those, and the page no longer calls our own refusals "busy".
- **Right for the wrong reason, in our own tool.** For the median of 3, 7 and 8 the AI wrote "the middle one, b". That is right only because the numbers were in order, the exact fault we look for in children. Now a second, separate reading must give the same answer on hundreds of other numbers, or we stop.
- **One pair of brackets.** Most of those refusals had the same cause: inside a sum the AI wrote `{a} * {b}`, copying the brackets from the question, and our reader knew only `a * b`.
- **19 of 20, on a third set.** 20 more questions written before the repairs were tested, run once. No wrong answer shown, 16 of 16 answers agreed by both readings, 6 of 7 known traps found. This is the score we report. The 12 of 20 stays on record.
