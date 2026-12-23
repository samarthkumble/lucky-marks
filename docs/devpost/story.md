Take 64 real word problems whose answer is a highest common factor, like sharing two kinds of things into equal kits. Do not solve a single one. Just subtract the smaller number from the bigger one.

**You score 45 out of 64.**

In an online quiz, nobody sees your steps. You look fine, so nobody helps you. The fault is not in you. It is in the numbers somebody picked for the question.

## It happens to real students

Researchers studied 20,964 real answers from students on Eedi, a maths platform for schools. In 343 of them, the answer was right and the thinking was wrong. **Just two questions account for 71% of those** ([Imran and Bulathwela, 2026](https://arxiv.org/abs/2605.23925)).

| Question | What students did | Right by luck |
|---|---|---|
| (-8) - (-5) | 8 - 5 is 3, so put a minus in front: -3 | 138 |
| ?/10 = 9/15 | Spotted that 9 - 3 is 6, or cross-multiplied without knowing why | 107 |

The researchers ask question writers to check whether a known mistake gives the right answer, and to change the numbers if it does. **Lucky Marks is that check, in about ten seconds.**

![Two real questions, and the lucky working that gets full marks](https://raw.githubusercontent.com/samarthkumble/lucky-marks/main/docs/devpost/8-real-students.jpg)

## What it does

- **Read.** Type a maths question, such as "What is the perimeter of a rectangle 3 cm wide and 6 cm long?"
- **Guess.** AI writes down what a child might do wrong. One guess: multiply the sides, which gives the area.
- **Mark.** Code runs every guess. The area is 18, and so is the perimeter. Full marks for the wrong method.
- **Repair.** Code makes the smallest change that works, 6 to 5. Now the right answer is 16, the mistake gives 15, and the teacher can see it.
- **Prove.** Slide a ruler under any number: red values let a mistake through, green ones are fair.

A sample worksheet of eight questions is mended in one click. Lucky Marks is for anyone who writes questions where only the answer is seen: teachers, quiz makers and practice apps.

## Try it in 60 seconds, no login

1. Open [lucky-marks.vercel.app](https://lucky-marks.vercel.app) and watch 64 answers being marked.
2. Click **What is (-8) - (-5)?** and see the mistake behind 138 real lucky marks.
3. Slide a ruler until every red tick is gone.
4. Type a question of your own.

## AI guesses. Code decides. A teacher has the last word.

| Step | Who |
|---|---|
| Finds the numbers, writes the right method and 4 to 6 wrong ones | Google Gemini |
| Reads the question again without seeing the first reading. Both must agree on up to 600 other versions, or it stops | Gemini, checked by code |
| Marks every method with exact fractions, and adds the simple shortcuts the AI missed | Code |
| Finds the smallest change that catches them all and keeps the answer simple | Code |

The AI never decides whether a question is fair. It writes its methods in a tiny language I made, with no loops and no way to reach anything outside, so running what it wrote is safe.

Built with React, TypeScript and Vite on Vercel. 56 automated tests, and a second program, written separately, must agree with the first on 10,000 random questions every time the code changes.

## I measured it

**39 faulty questions. Who can fix them?**

| Who | Fixed |
|---|---|
| Small AI (Gemini Flash-Lite) | 12 of 39 |
| Small AI, given my list of wrong methods | 18 of 39 |
| ChatGPT | 29 of 39 |
| ChatGPT, given my list of wrong methods | **39 of 39** |
| Lucky Marks | **39 of 39** |

Asked to fix 16/64, where crossing out the sixes gives the right answer by luck, the small AI gave back 19/95. Cross out the nines and it happens again.

The jump from 29 to 39 is my favourite result. What even a strong AI was missing is the list of wrong methods, and a way to know it has finished. Lucky Marks brings both. (It should get all 39, because the same list marks it.)

**New questions.** It read 18 of 20 questions it had never seen cleanly, and showed no wrong answer. My first version managed 4.

**Not just luck.** Random numbers of the same size would score 38% on the subtracting trick. The real problems give 70%.

## The two bugs that made it better

**It got lucky too.** For the median of 3, 7 and 8, the AI wrote "take the second number". Right, but only because the numbers were already in order. That was the exact fault I was hunting, inside my own tool. So now a second reading must agree on other numbers.

**It missed the most famous one.** I typed (-8) - (-5) and it said "fair". The AI had not thought of that mistake, so now code tries the minus-sign shortcuts itself. Then it taught me something: turn the question round to (-5) - (-8), and a student who only forgets the minus signs gets full marks. No single version catches both. Lucky Marks writes a pair.

Every bug and every bad score is in the public [bug diary](https://github.com/samarthkumble/lucky-marks/blob/main/eval/DIARY.md).

## What I am proud of

- It flags both of those real questions, and repairs them.
- When it is not sure, it stops. No wrong answer reached the screen in any of my reading tests.
- Anyone can feel the problem in ten seconds and fix a question in sixty.

## What I learned

A right answer is weak evidence. That is true for a student, for an AI, and for my own tests.

## Responsible use and limits

- It judges questions, never students. Nothing you type is stored by me. It goes to Google Gemini to be read, so the page asks people to leave out names.
- "Fair" means fair against the wrong methods it tried. Children invent new ones, so a teacher should look before using it.
- It works for questions answered from their numbers, not proofs, drawings or essays.
- So far it has been tested on real questions, not yet with teachers in a classroom.

## What's next

A trial with teachers comes first. Then more topics, and checking a whole question bank at once.

## Credits

The 64 problems: ASDiv (Miao, Liang and Su, 2020, CC BY-NC 4.0). I publish the numbers, not the wording. The idea of this check: Imran and Bulathwela, "Catching the Correct Answer Trap". Wrong methods written as code: MalruleLib. Claude (Anthropic) helped me research, write and test the code. ChatGPT was the strong AI in the comparison, criticised the idea and drafted the design direction. The voice in the video is an AI voice, Google Gemini text-to-speech. Libraries: React, Vite, zod, Vitest. Fonts: Lexend and Kalam.
