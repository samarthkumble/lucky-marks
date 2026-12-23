# Lucky Marks

**Every test checks the student. This one checks the question.**

A child who only subtracts gets full marks on 45 of 64 real "highest common factor" questions. Lucky Marks finds the wrong methods that a maths question lets through, then finds the smallest change of numbers that catches them.

Work in progress for SLAY HACKS 2026. Results, limits and a video will be added here before the deadline.

## Run it

```bash
npm install
npm run dev            # the page, with ten ready questions
npm test               # unit tests
npm run prove -- 10000 # a second program checks the engine on random questions
```

Reading your own question and the plain AI comparison need the `api` folder to run on Vercel with `GEMINI_API_KEY` set (see `.env.example`).

## Data

The 64 questions come from ASDiv (Miao, Liang and Su, ACL 2020, CC BY-NC 4.0). `data/hcf-audit.json` holds only the numbers, the source site and the question id.

Made by Samarth Kumble with help from Claude. Code: MIT.
