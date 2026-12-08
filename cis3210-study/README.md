# CIS*3210 study site

A static study site for CIS*3210 Computer Networks (Fall 2026, Sajid Marhon), in two sections with a **Midterm | Final exam** switch in every page's header:

- **Midterm** (this folder): Week 0 through Reliable Data Transfer (October 20). Described below.
- **Final exam** (`exam/`): everything since the midterm, including the in-class Quizzes 11–19. See `exam/README.md`.

No build step, no dependencies.

- **Read** (`read.html`): eleven topics from the slides and Kurose & Ross (Ch. 1, 2.1–2.4, 2.6, 3.1–3.4), a cheat sheet, and nine step-through demos (encapsulation, DNS resolution, HTTP RTT counting, head-of-line blocking, demultiplexing, the UDP checksum, rdt3.0, utilization, Go-Back-N vs Selective Repeat).
- **In-class questions** (`review.html`): the prof's 36 questions from September 29 to October 22 (including RDT Quiz 2), each with a worked answer hidden until you open it, and a done checklist.
- **Textbook checks** (`knowledge.html`): **Knowledge Check practice** for 14 sections (1.1–1.5, 2.1–2.4, 2.6, 3.1–3.4): 96 items, one for each Kurose & Ross online Knowledge Check question in those sections, in the original order (data in `data/kc-ref.js`). Setups, numbers and correct answers follow the originals; the wording is the site's own. Each item names its source question, says how much of the original was available, and carries an answer-key note where the 9th edition disagrees with the transcription's key. **Extra practice** keeps the site's earlier questions (6 per section in `data/kc.js`, plus 4 from the topic quizzes). The prof's in-class questions are never mixed in.
- **Flashcards** (`flashcards.html`): 113 cards by topic. Marks the ones you know.
- **Quizzes** (`quiz.html`): 178 questions by topic (142 topic questions plus the 36 in-class questions turned into quiz form), with an explanation after each answer. About one in five are "select all that apply", and those explain every choice after you answer.
- **Practice exam** (`exam.html`): 50 questions with a 60- or 75-minute timer, or none. Exam A is 50 questions not used anywhere else; Exam B draws 50 from the quiz bank; Exam C is all 36 in-class questions plus 14 others. Results are broken down by topic and question type.

Progress (known cards, best quiz scores, exam history, an exam in progress) is saved in your browser's local storage. Nothing is sent anywhere.

## Set the exam date

Open `assets/common.js` and change the line near the top:

```js
const EXAM_DATE = null;
```

to, for example:

```js
const EXAM_DATE = new Date('2026-10-29T00:00:00-04:00');
```

The home page then shows the date and a countdown.

## Deploy to GitHub Pages

1. Create a new repository on GitHub (for example `cis3210-midterm`). Free accounts need it public for Pages.
2. Upload every file in this folder to the repository root, keeping the `assets/` and `data/` folders and the empty `.nojekyll` file.
   - From the command line:
     ```bash
     cd cis3210-study
     git init
     git add .
     git commit -m "Study site"
     git branch -M main
     git remote add origin https://github.com/<your-username>/cis3210-midterm.git
     git push -u origin main
     ```
   - Or on github.com: **Add file → Upload files**, then drag in the folder's contents.
3. In the repository, open **Settings → Pages**. Under **Build and deployment**, set **Source** to **Deploy from a branch**, pick **main** and **/ (root)**, and save.
4. After a minute or two the site is live at `https://<your-username>.github.io/cis3210-midterm/`.

## Run locally

Open `index.html` directly in a browser, or serve the folder:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## After editing

Browsers can keep old copies of `assets/` and `data/` files for a few minutes. Every page loads them with a version tag (`?v=...`); change it in all the HTML files after an edit so visitors get the new files straight away.

## Editing content

- Flashcards: `data/flashcards.js`
- Knowledge Check practice: `data/kc-ref.js`
- Extra practice (Textbook checks page): `data/kc.js`
- Quiz questions: `data/bank.js`
- Practice Exam A: `data/exam.js`
- In-class questions (quiz versions and worked answers): `data/review.js`. Optional fields: `followups` (your questions asked in class, shown under "Additional clarification") and `choiceSource` (`'recalled'` for choices remembered from the quiz, `'written'` when none were recorded), with `addedChoices` / `completedChoices` listing choices written or finished for this site.

Each question has `id`, `topic`, `kind` (`concept`, `scenario`, `calc` or `code`), `q`, optional `code` (shown as a block), `options`, `answer` and `why`. `answer` is the index of the correct option, or an array of indices for a "select all that apply" question. Options are shuffled when shown, so the stored order doesn't matter. Wrap code words in backticks and use `**bold**` for emphasis.

Topic keys: `intro`, `internet`, `apps`, `http`, `dns`, `email`, `sockets`, `transport`, `udp`, `rdt`, `pipeline`, `review`.

The site uses Atkinson Hyperlegible and JetBrains Mono from Google Fonts and falls back to system fonts offline.

## Knowledge Check source and reuse permission

The Knowledge Check items follow the questions in [daf2a/Computer_Networking_Problemset](https://github.com/daf2a/Computer_Networking_Problemset), a transcription of the official checks at gaia.cs.umass.edu/kurose_ross/knowledgechecks. The repo has no license, and copying the checks there does not give anyone reuse rights; the questions belong to the authors (Kurose and Ross) and their publisher.

What this site publishes: reworded questions, choices and explanations written for the site, figures redrawn from the numbers in each setup, facts and numbers, links, and two short quotes of the transcription's answer key inside answer-key notes.

Needs permission before it can be published here:
- the original question wording (all 96 items, plus 1.3 Q5 and 2.2 Q14–15, which are left out)
- the original answer-choice wording
- the 12 original figure images in the transcription's `img/knowledge` folder
- any text or figures from the textbook itself

The authors invite comments at kurose@cs.umass.edu.
