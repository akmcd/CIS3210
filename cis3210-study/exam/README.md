# CIS*3210 Final exam review

The final-exam section of the CIS*3210 study site (Fall 2026, Sajid Marhon), covering everything since the midterm. It lives in `cis3210-study/exam/` of the akmcd/CIS3210 repo, next to the midterm section, and the **Midterm | Final exam** switch in every page's header moves between the two (staying on the same page, e.g. Quizzes to Quizzes). No build step, no dependencies.

Live at **https://akmcd.github.io/CIS3210/cis3210-study/exam/**. The midterm section is at https://akmcd.github.io/CIS3210/cis3210-study/.

- **Read** (`read.html`): nine sections from the slides and Kurose & Ross (3.4 from rdt3.0 on, 3.5.1–3.5.5), a cheat sheet, and seven step-through demos (rdt3.0, utilization, Go-Back-N vs Selective Repeat, SR window vs sequence numbers, TCP retransmission scenarios, RTT estimation, flow control).
- **In-class questions** (`review.html`): the prof's in-class quizzes since the midterm (Quizzes 11–14, 16, 17), each with a worked answer hidden until you open it, and a done checklist. Quiz 17 Q3–Q5 and Quizzes 18–19 are placeholders written from the slides (`placeholder: true`) until the real questions are added. Quiz 15 isn't in yet.
- **Textbook checks** (`knowledge.html`): Knowledge Check practice for 3.4 (pipelining onward) and 3.5, plus extra practice.
- **Flashcards** (`flashcards.html`): 25 cards with the essential definitions, formulas and protocol rules.
- **Quizzes** (`quiz.html`): multiple choice by topic, including "select all that apply", with an explanation after every answer.
- **Practice exam** (`exam.html`): 50 questions with a 60- or 75-minute timer, or none. Exam A is 50 questions not used anywhere else; Exam B draws 50 from the quiz bank; Exam C includes every in-class question.

Progress is saved in your browser's local storage. Nothing is sent anywhere.

## Set the exam date

Set in `assets/common.js` (`EXAM_DATE`), currently Monday, December 14, 2026. The home page shows a countdown.

## Editing content

- In-class questions: `data/review.js` (fields: `date`, `lecture`, `num`, `ctx`, `q`, `options`, `answer`, `explain`, `why`, `worked`; optional `choiceSource: 'recalled'` or `'written'`, `addedChoices` / `completedChoices` for choices written or finished for practice, `placeholder: true` for a question written from the slides in place of a real one, `stemNote` for a note about the wording, `answerFigure` for a diagram shown with the answer). To replace a placeholder, overwrite its entry and delete `placeholder: true`.
- Quiz questions: `data/bank.js`
- Practice Exam A: `data/exam.js`
- Flashcards: `data/flashcards.js`
- Knowledge Check practice: `data/kc-ref.js`; extra practice: `data/kc.js`

`answer` is the index of the correct option, or an array of indices for "select all that apply". Options are shuffled when shown. Wrap code words in backticks and use `**bold**` for emphasis.

Topic keys: `rdt3`, `pipeline`, `gbn`, `sr`, `tcpconn`, `tcpseq`, `tcprtt`, `tcprdt`, `flow`, `review`.

After editing, bump the `?v=...` tag in the HTML files so browsers fetch the new files.

## Knowledge Check source

The Knowledge Check items follow the questions transcribed in [daf2a/Computer_Networking_Problemset](https://github.com/daf2a/Computer_Networking_Problemset), which copies the official checks at gaia.cs.umass.edu/kurose_ross/knowledgechecks. The questions belong to the authors (Kurose and Ross) and their publisher; this site rewords them and checks every answer against the 9th edition.
