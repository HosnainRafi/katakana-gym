# Katakana Gym — Design Directions

## Approach 1

**Theme Name:** Sumi Scoreboard

**Very Brief Intro:** A calm, editorial take on an athletic training log: rice-paper warmth, ink-black structure, and a single energetic vermilion accent. It makes regular practice feel like accumulating quiet, visible wins rather than passing a test.

**Probability:** 0.043

## Approach 2

**Theme Name:** Station Stamp Journal

**Very Brief Intro:** A friendly Japanese transit-inspired collection interface built around route cards, stamp marks, and the feeling of moving forward one stop at a time. It positions new Katakana as familiar landmarks instead of obstacles.

**Probability:** 0.081

## Approach 3

**Theme Name:** Calm Paper Workshop

**Very Brief Intro:** A restrained study atelier that pairs tactile paper tones with spacious reading prompts and gentle pencil-like annotations. It is reassuring and reflective, with progress presented as a growing personal notebook.

**Probability:** 0.022

---

# Chosen Direction: Sumi Scoreboard

## Design Movement

**Japanese editorial sports graphics meets contemporary learning-product design.** The interface borrows the composure of Japanese print design and the momentum of a training scorecard, avoiding both textbook ornament and overstimulating game UI.

## Core Principles

1. **Reading is the hero.** Katakana receives oversized, breathable space and visual priority at every moment.
2. **Progress is evidence, not pressure.** Bars, stamps, and records frame practice as a collection of small gains.
3. **Warm structure calms anxiety.** Strong black typography and deliberate rules sit on an off-white paper ground; feedback is precise but never punitive.
4. **Motion confirms, never distracts.** Interactions have a quick physical response; only meaningful milestones earn richer movement.

## Color Philosophy

The foundation is **rice-paper cream** rather than sterile white, making long sessions feel softer. Ink-black anchors Japanese text for exceptional reading contrast. **Gym Vermilion** signals action and earned progress, but remains scarce so it never feels like an error color. Mineral sage carries completed and steady states, while pale persimmon and sunlit yellow introduce gentle warmth to support confidence.

## Layout Paradigm

The app is arranged as a **training board**, not a centered dashboard. On desktop, an asymmetric slim navigation rail anchors the left edge while the practice surface and insight cards have intentionally unequal widths. On mobile, the rail becomes a compact mission strip; the active reading card fills the hierarchy with one clear next action.

## Signature Elements

1. **Kana grid rules:** fine graph-paper lines and subtle registration ticks behind practice surfaces, making the Japanese script feel measured and approachable.
2. **Earned stamp marks:** small irregular vermilion circles/squares denote unlocked milestones and completed missions.
3. **Tempo rings:** concentric timer and confidence motifs that show rhythm without turning speed into a threat.

## Interaction Philosophy

Every answer is acknowledged as an attempt. Answer checking gently reveals pronunciation and meaning in place, then invites a confidence choice. Buttons have a small press response, keyboard shortcuts are visible but quiet, and practice sessions move one prompt at a time with no surprise resets.

## Animation

Use a snappy custom ease-out (`cubic-bezier(0.23, 1, 0.32, 1)`) with 120–220ms transitions. Kana and answer details rise a few pixels and fade in rather than bouncing; correct responses receive a brief vermilion stamp pulse. Stagger dashboard modules by 45ms on initial entry. Respect `prefers-reduced-motion` by removing all nonessential transitions and pulse effects.

## Typography System

**Zen Kaku Gothic New** is the primary display and Japanese reading face: medium to bold for navigation and exceptionally large, open Katakana for prompts. **DM Mono** is reserved for XP, timer data, shortcuts, and transliteration, giving progress a training-log character. English helper copy uses Zen Kaku at a relaxed line height. Headlines use tight tracking; Japanese prompt text retains generous leading and no arbitrary letter spacing.

## Brand Essence

**Katakana Gym is a confidence-building reading practice space for N5 learners who want Katakana to feel automatic, not intimidating.**

Personality: **assured, considerate, energetic**.

## Brand Voice

Headlines are active and specific; CTAs focus on a single low-pressure action; microcopy normalizes uncertainty while naming what improved.

Example lines:

> Read it once. Your brain will remember the shape.

> Almost — the long vowel is doing the work here.

## Wordmark & Logo

The mark is an abstract **rising kana track**: three offset graphite strokes curve upward around a vermilion square, suggesting a character becoming a fluent word. The mark is used without text in the app icon and paired with a custom uppercase `KATAKANA / GYM` lock-up in the header.

## Signature Brand Color

**Gym Vermilion — #E35D35.** A focused, ownable warm red used for action, earned stamps, and the primary reading rhythm.
