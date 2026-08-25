# Katakana Gym

> **A confidence-first reading practice web app for Katakana and everyday Japanese.**

Katakana Gym is a responsive, local-first learning experience that helps beginners read Katakana without turning practice into a high-pressure test. The app combines short Katakana drills with a **Daily Life Japanese** reading library of **200 original, progressive N5-level passages**.

The interface uses a warm editorial **Sumi Scoreboard** design: rice-paper surfaces, ink-black reading fields, restrained vermilion progress marks, and visible evidence of small wins. Japanese is always the primary reading surface; Romaji, English meaning, vocabulary, and grammar are optional help layers.

## What learners can do

| Area | What it supports |
|---|---|
| **Katakana practice** | Character-shape recognition, word reading, mixed-sentence reading, and low-pressure review. |
| **Daily Life Japanese** | 200 short readings about everyday topics, organized across five progressive difficulty levels. |
| **Reading support** | Optional Japanese audio, Romaji, English meaning, vocabulary notes, grammar notes, and a self-directed read-aloud step. |
| **Personal review** | Mark passages as difficult, favorite useful readings, and return to uncertain Katakana words. |
| **Local progress** | Stores practice history, streaks, XP, confidence, passage status, audio plays, and review flags in the browser. |
| **Comfort controls** | Dark surface, larger Japanese text, and reduced-motion preferences. |

## Daily Life Japanese library

The reading library is deliberately progressive. It starts with short, highly supported everyday sentences and grows into short daily-life stories. Every passage is original and includes a title, topic, difficulty level, Japanese text, Romaji, English meaning, vocabulary, grammar notes, and automatically detected Katakana vocabulary.

| Level | Reading shape | Typical support |
|---|---|---|
| **1** | 2–3 very short sentences | Common verbs, basic sentence patterns, familiar daily actions. |
| **2** | 3–4 short sentences | More complete routines, places, and food-related moments. |
| **3** | 4–5 connected sentences | Simple sequencing, preferences, and contextual Katakana. |
| **4** | 5–7 sentences | Natural daily interactions and short dialogues. |
| **5** | 6–10 sentence stories | Small narratives about ordinary days, travel, study, errands, and plans. |

The 200 currently included readings span 20 practical areas: Daily Routine, Food and Drinks, Shopping, Family, Friends, Work, School, Transportation, Weather, Time and Schedule, Weekend, Japanese Study, Health, Home, Restaurants, Convenience Stores, Places, Hobbies, Technology, and Travel.

## Screens and direct preview links

The app begins on the training board. It presents a small daily Katakana mission, practice modes, progress evidence, a review queue, and a launch point for Daily Life Japanese.

For development and review, the app also supports direct query-based previews:

| Experience | Local URL |
|---|---|
| Dashboard | `http://localhost:3000/` |
| Katakana word practice | `http://localhost:3000/?view=practice&kind=words` |
| Character practice | `http://localhost:3000/?view=practice&kind=characters` |
| Sentence practice | `http://localhost:3000/?view=practice&kind=sentences` |
| Daily Life library | `http://localhost:3000/?view=library` |
| Passage reader example | `http://localhost:3000/?view=reader&passage=passage-86` |

These routes are useful for visual QA. Normal learner navigation stays inside the app.

## Run the project locally

### Requirements

Use **Node.js 22+** and **pnpm**. The project already includes its dependency lockfile.

### Commands

```bash
# Install dependencies
pnpm install

# Start the local development server
pnpm dev

# Check TypeScript types
pnpm check

# Create a production build
pnpm build
```

The development server runs on port `3000` by default.

## Project map

```text
katakana-gym/
├── client/
│   ├── index.html                 # Document title, font imports, app entry point
│   └── src/
│       ├── App.tsx                # Theme provider and top-level route shell
│       ├── index.css              # Global tokens, Sumi Scoreboard styling, responsive rules
│       ├── pages/
│       │   └── Home.tsx           # Dashboard, practice flow, settings, app navigation
│       ├── components/
│       │   └── DailyLifeLibrary.tsx # Library shelf and progressive passage reader
│       └── lib/
│           ├── learning-data.ts   # Katakana characters, words, and sentence practice data
│           ├── daily-life-data.ts # 200 Daily Life Japanese passages and metadata
│           └── progress.ts        # Local-first practice and passage progress model
├── server/                        # Static-hosting compatibility server; do not add app logic here
├── ideas.md                       # Chosen visual and brand direction
└── todo.md                        # Delivery and maintenance checklist
```

## How progress works

There is no backend, account system, or database in the current app. Progress is saved in the browser with local storage under the key `katakana-gym-progress-v1`.

| Data type | Examples |
|---|---|
| **Practice record** | Correctness, response time, confidence, spaced-review time, XP, streak, and practice history. |
| **Passage record** | Reading status, read count, last-read date, audio plays, vocabulary-note views, favorites, and difficult flags. |
| **Preferences** | Dark surface, larger Japanese text, and reduced motion. |

This design makes the app usable without sign-in, but it also means progress is device- and browser-specific. Clearing local browser storage resets the saved record.

## Working with content

### Katakana practice data

Edit `client/src/lib/learning-data.ts` to change character questions, word prompts, sentence prompts, accepted Romaji readings, meanings, hints, and word chunks.

### Daily Life passages

Edit `client/src/lib/daily-life-data.ts` to work with the passage library. Preserve the `DailyPassage` shape and keep IDs stable once progress may exist in a learner’s browser.

Each passage should have:

```ts
{
  id: "passage-86",
  number: 86,
  title: "A Movie",
  category: "Friends",
  difficulty: 3,
  japanese: "...",
  romaji: "...",
  meaning: "...",
  vocabulary: [{ japanese: "...", romaji: "...", meaning: "..." }],
  grammar: ["..."],
  katakana: [{ japanese: "...", meaning: "...", romaji: "..." }],
}
```

### Content quality rules

Keep passages original, beginner-friendly, and realistic. Japanese should come first. Romaji and English should act as optional scaffolding rather than replacing reading. Avoid overly dense text, unexplained grammar jumps, generic filler, and fictional customer testimonials or ratings.

## Guide for AI contributors

AI assistants should treat this section as the project’s working contract.

### Product rules

1. **Reading is the hero.** Make Japanese, especially Katakana, visually dominant wherever practice happens.
2. **Support is progressive.** Do not show Romaji, English, vocabulary, and grammar by default when a learner opens a passage.
3. **Confidence matters.** Do not use streak-breaking language, red failure states, timer pressure, or punishments for mistakes.
4. **Keep it local-first.** Do not add authentication, remote tracking, or a backend unless the feature request explicitly requires it.
5. **Do not fabricate user-generated content.** Never add fake reviews, ratings, learner testimonials, or simulated social proof.

### Design rules

The visual direction is **Sumi Scoreboard**. Preserve the rice-paper field, ink-black structure, vermilion as a measured progress signal, graph rules, stamp language, mono training-log numerals, and asymmetric editorial layout.

Do not dilute the design with generic centered cards, purple gradients, excessive rounded corners, neon effects, or a default Inter-only typography system. Prefer crisp borders, deliberate whitespace, controlled movement, and readable contrast. Consult `ideas.md` before making substantial visual changes.

### Engineering rules

| Do | Avoid |
|---|---|
| Keep page flows in `client/src/pages/Home.tsx` and reusable passage UI in `client/src/components/`. | Moving learner logic into `server/`; it is not the app backend. |
| Use the semantic color tokens in `client/src/index.css`. | Hard-coding a new, unrelated color system inside components. |
| Preserve local-storage migrations by merging new fields with defaults. | Replacing saved progress objects without backwards compatibility. |
| Run `pnpm check` and `pnpm build` after implementation work. | Shipping TypeScript errors or relying only on visual inspection. |
| Use `speechSynthesis` as optional listening support. | Presenting browser audio as a guaranteed pronunciation assessment. |

### Suggested implementation order

When adding a learner-facing feature, first define the data shape, then update local progress behavior, build the focused interface, connect accessible controls, test narrow and desktop layouts, and finally run TypeScript and production builds. Ask: **“Does this make reading more visible, more manageable, or more meaningfully reviewable?”** If not, it probably does not belong in the current experience.

## Accessibility and interaction

The app supports keyboard practice, visible focusable controls, reduced motion, larger Japanese type, and browser-provided Japanese speech synthesis where available. Practice controls should remain usable with a keyboard. Avoid attaching meaningful actions only to hover or pointer gestures.

The speech feature is listening support, not an automated fluency or pronunciation score. Read-aloud is intentionally self-directed.

## Contributing

Keep pull requests small and focused. Describe the learner problem being solved, list modified data models or screens, and include the result of `pnpm check` and `pnpm build` in the pull request description.

Before opening a pull request, run:

```bash
pnpm check
pnpm build
```

## Public repository

Source code is available at [github.com/HosnainRafi/katakana-gym](https://github.com/HosnainRafi/katakana-gym).

---

Built as a focused reading gym: **slow is still forward.**
