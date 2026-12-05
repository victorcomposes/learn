# Anneal

Learn it. Build it. Keep it.

Anneal is a static learning site. Each idea has an animated lesson, recall cards, a hands-on coding lab and a one-page cheatsheet. Cards and passed labs come back on a spaced-review schedule. Annealing makes metal stronger by heating it again at intervals. Spaced review does the same for memory.

The site runs on GitHub Pages under a sub-path. Every URL is relative and every route is a hash route.

## Sections

- **Today**: work that is due, the lesson to continue, lessons to re-learn, the day streak and overall progress.
- **Learn**: the course tree with a status per lesson, and the lesson itself. Courses, parts and modules collapse, and the choice is remembered in this browser.
- **Review**: spaced recall. Cards come first, then links to each due lab.
- **Labs**: write code in the browser and run the tests in a sandboxed worker.
- **Cheatsheets**: one printable page per idea.
- **Search**: press Ctrl+K or `/`.

Progress lives in one `localStorage` document in one browser. Use Export and Import in the footer to move it.

## Stack

Vite, React and TypeScript in strict mode. CodeMirror 6 is the lab editor. Vitest runs the tests. There is no UI kit, no CSS framework, no state library and no router library.

Node 22.18 or newer is needed for `npm run build:content`, because it runs TypeScript directly. The Vite build and the tests need Node 22.

## Commands

```
npm install
npm test               # unit tests
npm run build:content  # validate concepts, build lessons, prove labs, write the generated files
npm run build          # type-check and build the site into dist/
npm run dev            # local dev server
```

CI runs `npm ci`, `npm test` and `npm run build`. It never builds lessons. Run `npm run build:content` locally and commit its output with the sources. `npm test` fails when `src/generated/content.json` is older than `concepts/`, `labs/` or `course.json`.

## Content

### Add a concept

1. Create `concepts/<id>.json`. The file name equals `id`.
2. Fields: `id`, `track` (`swe`, `security`, `devops` or `data`), `title`, `why`, optional `sources` (URLs), `lesson`, `cards`, optional `cheatsheet` and optional `lab`.
3. `lesson` is a JSON document for the [animated-diagram](https://github.com/victorcomposes/animated-diagram) engine. Its `SKILL.md` describes the schema.
4. Each card is `{ "id", "q", "a", "step" }` with optional `points`. `step` is a 1-based index into `lesson.steps`. `points` holds 2 or 3 short strings of 90 characters or fewer: the points a full answer needs.
5. `cheatsheet` is `{ "summary", "points", "pitfalls" }`. The summary is 160 characters or fewer. There are 3 to 6 points and 1 to 3 pitfalls.
6. `lab` is `{ "title", "prompt", "hints" }` with up to 3 hints. Inline text supports paragraphs, `code` and **bold**.
7. Add the concept id to a module's `lessons` in `course.json`. The module's track must match the concept's track.

### The course tree

`course.json` is `{ "courses": [ { "id", "title", "note"?, "modules": [ ... ] } ] }`. Each module is `{ "id", "title", "track", "part"?, "lessons", "planned" }`. `part` is a heading that groups neighbouring modules, and a part's modules must stay together. `lessons` holds concept ids and may be empty when `planned` lists titles. Course and module ids are unique across the file, and every concept sits in exactly one module.

### Labs

A concept with a `lab` key needs `labs/<id>/starter.js`, `solution.js` and `tests.js`. Each file is an ES module with no imports. `starter.js` and `solution.js` export the same named functions. `tests.js` exports `tests`, an array of `{ name, run: async (m) => {} }`. `m` is the learner's module, and a failed test throws an `Error`.

`npm run build:content` runs each lab in a Node worker thread with a time limit. It fails the lab unless the solution passes every test and the starter fails at least one.

### Build messages

The content build writes every part that passed. It prints one `FAIL` line per problem and exits with code 1 if any part failed. A bad cheatsheet, lab or card `points` value drops only that part. A bad core field drops the whole concept.

To try a schema change before the real files have it, set `ANNEAL_CONCEPTS_DIR` to a folder that holds a copy of the concepts.

Lesson pages are prebuilt by the [animated-diagram](https://github.com/victorcomposes/animated-diagram) engine and committed. The content build looks for the engine's `build.mjs` at `~/.claude/skills/animated-diagram/build.mjs`, the path where the engine installs as a Claude Code skill. Set `ANIMATED_DIAGRAM_BUILD` to use another path. The site uses the engine's embed mode (`?embed=1`), so the lesson takes the site's theme and reports each step.

## Generated files

Do not edit these by hand. `npm run build:content` rewrites them, and both are committed.

- `public/lessons/<id>.html`: the prebuilt lesson pages.
- `src/generated/content.json`: the validated content (`sourceHash`, `courses`, `concepts`), with a hash of its sources.
