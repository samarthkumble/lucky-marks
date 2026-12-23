Take 64 real word problems whose answer is a highest common factor, like sharing two kinds of things into equal kits. Do not work out a single one. Just subtract the smaller number from the bigger one.

**You score 45 out of 64.**

In an online quiz you type only the answer. Nobody sees your steps. From one right answer, nobody can tell that you never understood it. You look fine, so nobody helps you.

The fault is in the numbers someone picked for the question.

## What it does

Lucky Marks tests the question before a student ever sees it.

1. You type a maths question, for example "What is the perimeter of a rectangle 3 cm wide and 6 cm long?"
2. AI guesses what a child might do wrong. One guess is to multiply the sides, which gives the area.
3. Code runs every guess. The area is 18, and so is the perimeter. **Full marks for the wrong method.**
4. Code changes one number, 6 to 5. Now the right answer is 16 and the mistake gives 15. The mistake shows.

You can also slide a ruler under each number and see which values are fair (green) and which let a mistake through (red), or fix a whole worksheet at once.

It is for anyone who writes questions where only the answer is seen: teachers, quiz makers and people who run practice apps.

## How AI is used, and what code decides

| Step | Who |
|---|---|
| Finds the numbers, writes the right method and 4 to 6 wrong ones | Google Gemini API (gemini-3.1-flash-lite first, then gemini-3.5-flash-lite and gemini-3.6-flash if it is slow or busy) |
| Refuses a reading that changes the wording, loses a number or breaks | Code |
| Reads the question a second time, without seeing the first reading | Google Gemini |
| Checks that both readings agree on up to 600 other versions. If they differ, it stops. If the second answer never comes, the page says so | Code |
| Marks every method with exact fractions, and adds every one-step sum the AI missed | Code |
| Finds the smallest change that catches every method and keeps the answer simple | Code |

The AI never decides whether a question is fair. It writes its methods in a tiny language I made, with no loops and no way to reach anything outside, so running what it wrote is safe.

## How I built it

React, TypeScript and Vite on Vercel, with Gemini called from the server. The checking part is plain TypeScript with 52 automated tests. A second program, written separately in a different way, must agree with it on 10,000 random questions every time the code changes.

## Does it work? Good and bad results

**39 faulty questions. Who can fix them?**

| Who | Fixed |
|---|---|
| Small AI (Gemini Flash-Lite), on its own | 12 of 39 |
| Small AI, given my list of wrong methods | 18 of 39 |
| ChatGPT, on its own | 29 of 39 |
| ChatGPT, given my list | 39 of 39 |
| Lucky Marks | 39 of 39 |

When I asked the small AI to fix 16/64, where crossing out the sixes gives the right answer by luck, it gave back 19/95. Cross out the nines and it happens again.

ChatGPT with my list did as well as my tool, so I will not say that AI cannot do this. What it lacked was the list of wrong methods, and a way to know it had finished. Lucky Marks brings both. The 39 for Lucky Marks is expected, because it is marked by the same list it searches.

**Reading new questions.** On 20 questions the AI had never seen, it handled 19 and showed no wrong answer. One of those 19 was refused for the wrong reason, so 18 are clean. An earlier unseen set scored only 12.

It found the trap I had in mind in 5 of 7 questions, one short of my own pass mark.

**The 45 of 64.** Random numbers of about the same size would give 38%. The real problems give 70%. One of the 64 has a third number. Without it the score is 44 of 63, still 70%.

## Challenges

**My own tool got lucky too.** For the median of 3, 7 and 8, the AI wrote "take the second number". That is right, but only because the numbers were already in order. It was the fault I was hunting in school questions, inside my own tool. That is why there is now a second reading that must agree on other numbers.

**My first AI test scored 4 out of 20.** My prompt asked for a rule in one format and my check wanted another. Later, on questions it had never seen, it scored 12 out of 20, mostly because the AI wrote one extra pair of brackets and my code refused it. No wrong answer reached the screen either time, because the check refuses anything it is not sure of. Every bad score is still in the [bug diary](https://github.com/samarthkumble/lucky-marks/blob/main/eval/DIARY.md).

## What I am proud of

- It shows its bad results next to its good ones.
- When it is not sure, it stops.
- Anyone can try it in one minute, with no login.

## What I learned

A right answer is weak evidence. That is true for a student, for an AI, and for my own tests.

## Limits and responsible use

- "Fair" means fair against the wrong methods it tried. Children invent others.
- No teacher has tested it yet. That is the first thing I want to change.
- It does not say how many students use each wrong method.
- It works for questions answered from their numbers, not proofs, drawings or essays.
- It never sees or marks a student. Typed questions go to Google Gemini and are not stored by me, and the page asks people to leave out names.
- A teacher should still look at each result before using it.

## What's next

Test it with real teachers, add more topics, and check a whole question bank at once.

## Credits and tools

- The 64 word problems: ASDiv (Miao, Liang and Su, 2020, CC BY-NC 4.0). I publish the numbers, not the wording.
- The idea that question writers should make this check by hand: Imran and Bulathwela, "Catching the Correct Answer Trap". Wrong methods written as code: MalruleLib. Lucky Marks joins the two and repairs the question.
- Claude (Anthropic) helped me research, write and test the code. ChatGPT was the strong AI in the comparison, criticised the idea, and drafted the design direction.
- The voice in the video is an AI voice, Google Gemini text-to-speech.
- Libraries: React, Vite, zod, Vitest. Fonts: Lexend and Kalam.
