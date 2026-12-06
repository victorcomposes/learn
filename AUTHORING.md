# Authoring a lesson

One lesson is one file, `concepts/<id>.json`, plus three lab files in `labs/<id>/`. The learner memorises this content, so accuracy comes first.

## The reader

A senior .NET engineer who also owns security and DevOps work. They know SQL, HTTP and message queues from daily use. Teach the mechanism, not the vocabulary.

## Sources and originality

- Write from primary sources that you fetch and read in this session: the original paper, the official documentation of a real system, an RFC, or an engineering post by the people who built the system. List every URL you read in `sources`.
- State nothing a source does not support. If you cannot confirm a claim, leave it out. Sample numbers must read as examples, not measurements.
- A course may follow the chapter order of a book. The book is a syllabus only. Do not quote it, paraphrase its passages, or reuse its figures or its worked examples. Use your own example for each lesson.

## Concept file

```json
{
  "id": "lsm-tree",
  "track": "data",
  "title": "2 to 5 words, the same as lesson.title",
  "why": "One sentence: when this matters at work.",
  "sources": ["https://..."],
  "lesson": { },
  "cards": [ { "id": "c1", "q": "...", "a": "...", "points": ["...", "..."], "step": 3 } ],
  "cheatsheet": { "summary": "...", "points": ["..."], "pitfalls": ["..."] },
  "lab": { "title": "...", "prompt": "...", "hints": ["..."] }
}
```

`id` equals the file name: lower case letters, digits and hyphens. `track` is `swe`, `security`, `devops` or `data`. The validator in `src/content/validate.ts` is the authority on every field and limit. Read it.

### lesson

An animated-diagram document. Read `SKILL.md` in the engine repo copy, `C:\Projects\animated-diagram\skills\animated-diagram\`, in full: schema, limits and "Writing good lessons".

- Use `"style": "paper"`. Use 5 to 8 steps. `layout` is `network` for message order between machines, `lesson` for one idea.
- Animate the mechanism: data that moves, a structure that changes, a failure and what handles it. Show at least one failure or bad outcome where the topic has one.
- Keep each step body short enough to read without scrolling at 1440x900.

### cards

4 to 6 per lesson.

- Ask why, what breaks, or what happens next. Never a bare definition.
- `a` is one or two short sentences. Every idea in it is shown in the lesson step that `step` points at (1-based).
- `points`: 2 or 3 strings of 90 characters or fewer. One distinct idea each, no overlap, in the order of the answer, covering the answer and nothing more.
- At least one failure card per lesson.

### cheatsheet

`summary` of 160 characters or fewer, 3 to 6 `points`, 1 to 3 `pitfalls`. Only inline `code` and **bold**. It agrees with the lesson and the sources.

### lab

The learner builds the mechanism of the lesson in JavaScript. The solution is 15 to 40 lines.

- `labs/<id>/starter.js`, `solution.js`, `tests.js`. ES modules with no imports. They run unchanged in a browser module Web Worker and in Node 22. Allowed globals: the language itself, `crypto.subtle`, `TextEncoder`, `TextDecoder`, `btoa`, `atob`.
- `starter.js` and `solution.js` export the same named functions. The starter has a JSDoc contract per function and a body that throws `new Error('Not implemented')`.
- `tests.js`: `export const tests = [{ name, run: async (m) => { ... } }]`. `m` is the learner's module. A failed test throws an `Error` that says what was expected and what came back. 4 to 8 tests.
- Deterministic and fast: no network, no real waiting, no `Math.random`, no `Date.now`. Time, randomness and I/O come in as parameters, and the tests pass fakes.
- `prompt` states what to build, the contracts and one worked example. It does not give the solution. Paragraphs are separated by a blank line. `hints`: up to 3, from gentle to nearly the answer.
- A rule the lab simplifies is named as a simplification in the prompt.

## Proof before hand-off

Work in a private subfolder of your temp folder. Other agents share the machine.

1. Lesson: write the `lesson` object alone to a temp file. Build it with the repo copy of the engine: `node C:/Projects/animated-diagram/skills/animated-diagram/build.mjs lesson.json out.html`. Fix every error and act on every note that asks for action.
2. Run that copy's `check.mjs` on the page, with your own `CHROME_DEVTOOLS_AXI_SESSION` value for each parallel check. Headless only. Never bring a window to the foreground. It must end `check: ok`.
3. Open the `stepNN-end` and `99-last` shots at 390x844 and 1440x900. Nothing is clipped, overlapping or empty.
4. Lab: with a small runner, `solution.js` passes every test and `starter.js` fails at least one. Break the solution in one meaningful way in a temp copy and confirm a test catches it.
5. The concept file parses, every `cards[].step` is in range, and `validateConcept` from `src/content/validate.ts` reports no error.

## Building the site

`npm run build:content` builds every lesson page and `src/generated/content.json`. Set `ANIMATED_DIAGRAM_BUILD` to the engine's `build.mjs`. Add the lesson id to `course.json`. Then `npm test` and `npm run build`. Generated files are committed.
