A student is asked: what is (-8) - (-5)?

She thinks, "8 minus 5 is 3, it is negative, so -3." **Right answer. Full marks.**

Now ask her (-5) - (-8). She thinks the same thing: 8 minus 5 is 3, so -3. This time the answer is 3. She never understood it, and the first question hid that from everyone.

**Every test checks the student. Lucky Marks checks the question.**

## It happens to real students

Researchers studied 20,964 real answers from students on Eedi, a maths platform for schools. In 343 of them, the answer was right and the thinking was wrong. I call those lucky marks. **Just two questions account for 71% of them** ([Imran and Bulathwela, 2026](https://arxiv.org/abs/2605.23925)).

| Question | Lucky marks | A shortcut that works here |
|---|---|---|
| (-8) - (-5) | **138** | 8 - 5 is 3, so -3 |
| ?/10 = 9/15 | **107** | 9 - 3 happens to be 6 |

Those students need help, and the numbers somebody picked hid it. The researchers ask question writers to check whether a known mistake gives the right answer, and to change the numbers if it does. **Lucky Marks is that check, in seconds.**

![Two real questions, and a shortcut that gets full marks on each](https://raw.githubusercontent.com/samarthkumble/lucky-marks/main/docs/devpost/8-real-students.jpg)

## Then I tested real questions

I took 64 real word problems whose answer is a highest common factor, like sharing two kinds of things into equal kits. I did not solve a single one. I just subtracted the smaller number from the bigger one.

**I scored 45 out of 64.** Random pairs of about the same size that share a factor would give 38%. The real problems give 70%.

Then I ran Lucky Marks on every problem in that public set whose answer is one calculation: **1,657 real school word problems.**

**In 171 of them, one quick step, or just copying a number, gives the right answer.** That is 93 of the 136 problems about common factors and multiples, and about 1 in 20 of the rest. For example: 3 packs of 4 cupcakes, 5 get eaten, 7 are left. So is 3 + 4. In about 40 of them the quick step is right if the child knows why, so the answer alone cannot tell you.

Lucky Marks repaired all 171 in a second or two, 153 of them by changing a single number. You can press the button and watch it happen on your own device. A second program, written in another language, found the same 171 and agreed with every repair.

![1,657 squares, one for each real problem. 171 are red](https://raw.githubusercontent.com/samarthkumble/lucky-marks/main/docs/devpost/9-question-bank.jpg)

## What it does

- **Read.** Type a maths question, such as "What is the perimeter of a rectangle 3 cm wide and 6 cm long?"
- **Guess.** AI writes down what a child might do wrong. One guess: multiply the sides, which gives the area.
- **Mark.** Code runs every guess. The area is 18, and so is the perimeter. Full marks for the wrong method.
- **Repair.** Code makes the smallest change that works, 6 to 5. Now the right answer is 16, the mistake gives 15, and the teacher can see it.
- **Play.** Slide a ruler under any number: red values let a mistake through, green ones are fair.

It is for anyone who writes questions where only the answer is seen: teachers, quiz makers and practice apps.

## Try it in 60 seconds, no login

1. Open [lucky-marks.vercel.app](https://lucky-marks.vercel.app) and watch 64 answers being marked.
2. Click **What is (-8) - (-5)?** and watch a shortcut get full marks. Then see the pair of questions that catches it.
3. Slide a ruler until every red tick is gone.
4. Press **Repair all 171** and watch a whole question bank turn green.
5. Type a question of your own.

## AI guesses. Code decides. A teacher has the last word.

- **AI reads.** Google Gemini finds the numbers, writes the right method and guesses 4 to 6 wrong ones.
- **AI reads again.** It does not see its first reading. Both must agree on up to 600 other versions, or it stops. If the second reading is unavailable, the page says so.
- **Code marks.** It runs every method with exact fractions, and adds the simple shortcuts the AI missed.
- **Code repairs.** It finds the smallest change that catches them all and keeps the answer simple.
- **A teacher decides** whether to use the question.

Code gives the verdict, using the AI's guesses and its own. The AI writes its methods in a tiny language I made, with no loops and no way to reach anything outside, so running what it wrote is safe.

Built with React, TypeScript and Vite on Vercel. 59 automated tests, and a second program, written separately, must agree with the first on 10,000 random questions every time the code changes.

## I measured it

**39 faulty questions. Who can fix them?**

| Who | Fixed |
|---|---|
| Small AI (Gemini Flash-Lite) | 12 of 39 |
| Small AI, with my list | 18 of 39 |
| ChatGPT | 29 of 39 |
| ChatGPT, with my list | **39 of 39** |
| Lucky Marks | **39 of 39** |

Asked to fix 16/64, where crossing out the sixes gives the right answer by luck, the small AI gave back 19/95. Cross out the nines and it happens again. "My list" is the list of wrong methods for each topic.

The jump from 29 to 39 is my favourite result. What even a strong AI was missing is the list of wrong methods, and a way to know it has finished. Lucky Marks brings both. (It should get all 39, because the same list marks it.)

**Reading new questions.** Three sets of 20 questions it had never seen: it handled 4, then 12, then 19 (18 of them cleanly), as each round showed me what to fix. No wrong answer reached the screen in any round.

## A teacher tried it

My high school maths teacher tested a highest common factor question. She wrote to me, and said I could share it:

> "I used your application, it's great. I tried HCF concept question and it helped me identify variable in which students won't misunderstand the method."

(I corrected the spelling only.) That is one teacher, not a trial. The trial comes next.

## The two bugs that made it better

**It got lucky too.** For the median of 3, 7 and 8, the AI wrote "take the second number". Right, but only because the numbers were already in order. That was the exact fault I was hunting, inside my own tool. So now a second reading must agree on other numbers.

**It missed the one in the paper.** I typed (-8) - (-5) and it said "fair". The AI had not thought of that shortcut, so now code tries the minus-sign shortcuts itself. Then it taught me something: turn the question round to (-5) - (-8), and a student who only forgets the minus signs gets full marks. No single version catches both. Lucky Marks writes a pair.

The bugs, and the scores good and bad, are in the public [bug diary](https://github.com/samarthkumble/lucky-marks/blob/main/eval/DIARY.md).

## What I am proud of

- It flags both of those real questions. The first gets a pair. In the second it catches one more shortcut, 15 - 9 = 6, and changing 15 to 18 breaks that and 9 - 3 as well. (No numbers can catch a student who cross-multiplies without understanding.)
- When it is not sure, it stops.
- Anyone can feel the problem in ten seconds and fix a question in sixty.

## What I learned

A right answer is weak evidence. That is true for a student, for an AI, and for my own tests.

## Responsible use and limits

- It judges questions, never students. Nothing you type is stored by me. It goes to Google Gemini to be read, so the page asks people to leave out names.
- Random numbers would do about the same as the 1,657 real problems (13% against 10%). So this is not about careless writers. It is a check that has to be done. Some of the 171 shortcuts are ones few children would try, and the right sums came with the problems, so no AI read them.
- "Fair" means fair against the wrong methods it tried. It can miss one (it found 5 of 7 known traps in my last unseen test), and a shortcut it flags can also be part of right working. So a teacher should look at each result.
- It works for questions answered from their numbers, not proofs, drawings or essays.
- So far it has been tested on real questions and tried by one teacher. It has not been used in a class yet.

## What's next

A small trial. Give one class the original questions and the repaired ones, ask "How did you get it?", and count the lucky marks in each. Then more topics, and reading a whole question bank straight from its wording.

## Credits

The 64 problems: ASDiv (Miao, Liang and Su, 2020, CC BY-NC 4.0). I publish the numbers, not the wording. The idea of this check: Imran and Bulathwela, "Catching the Correct Answer Trap". Wrong methods written as code: MalruleLib. Claude (Anthropic) helped me research, write and test the code. ChatGPT was the strong AI in the comparison, criticised the idea and drafted the design direction. The voice in the video is an AI voice, Google Gemini text-to-speech. Libraries: React, Vite, zod, Vitest. Fonts: Lexend and Kalam.
