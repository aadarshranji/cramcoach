# CramCoach: lecture notes to an adaptive exam drill

Paste lecture notes or upload a PDF. A three-agent AI pipeline turns it into an exam drill:

1. **Planner agent** finds the examinable topics and learning objectives.
2. **Question writer agent** writes a mix of recall flashcards, MCQs with plausible distractors,
   and worked problems with step-by-step model answers, using only your material.
3. **Checker agent** independently re-solves every question and fixes or drops any that are wrong
   or not answerable from the notes, so you never drill a wrong answer.

Then you drill with **spaced repetition** (Leitner boxes): misses come back quickly, mastered
cards fade out, and a topic-mastery panel shows exactly where you're weak.

- Try it with no key: **Try demo deck** (Engineering Maths: Fourier series and transforms).
- With a free Gemini API key (aistudio.google.com) it works on any subject. The key stays in your browser.
- Export your deck as JSON.

## Responsible AI
- Grounded: agents are told to use only the uploaded material; the checker drops anything that isn't.
- Private: no backend, notes go only to the model API you choose, key stored locally.
- Transparent: the pipeline view shows how many questions the checker fixed or dropped.

## Built with
Vanilla JS, Gemini API (JSON mode), pdf.js, localStorage. Static, runs on GitHub Pages.
