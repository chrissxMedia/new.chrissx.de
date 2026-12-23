---
name: new-notice
description: Use when the user asks to create/write/draft/make a notice.
---

# New Notice

Create a new notice in `src/data/notices/<year>/<num>.md`.

## 1. Gather context

Read whatever the user gave you:

- If they pasted a GitHub PR, issue, commit, or URL, fetch its title, body,
  diff, and linked references (prefer `gh` for GitHub links) so you know what
  actually changed, what breaks, and whether old artifacts or endpoints remain
  available.
- For infrastructure or downtime notices, check the
  `chrissxMedia/chrissx.de.conf.sh` repo to confirm affected public services.
- Check the latest files in `src/data/notices/<year>/` to find the next
  sequential integer `<num>` and match existing tone.

## 2. Clarify ambiguities before writing

If anything material is unclear or missing from the prompt and source link, ask
the user using the active harness's structured question tool.

Common things to clarify when not already stated:

- **Timeframe / date**: when the change or maintenance happens (date, start/end
  time, or approximate period like "early Nov 2026").
- **Impact / downtime**: expected downtime duration, whether old files/endpoints
  remain available, or which public services are affected.
- **Scope / length**: whether this should be a brief 2-3 sentence note or a
  detailed breakdown with subsections.

Skip questions when the prompt and linked source already answer them. Do not
invent dates, timeframes, or migration steps.

## 3. Write the notice

Create `src/data/notices/<year>/<num>.md` with this frontmatter:

```markdown
---
title: Concise title without trailing period
date: Dec 2026
archived: false
---
```

- **`date`**: use `[early |mid |late ]<Mon> <YYYY>` (e.g. `Dec 2026`,
  `early Oct 2026`).
- **`archived`**: `false` for active/upcoming notices, `true` only if the event
  is already finished.
- **Voice**: first-person plural ("We ..."), plain, direct, technical prose. No
  filler or hype.
- **Length**: keep low-impact changes and deprecations to one short paragraph
  (see 2026/5, 7, 9). Use `####` headings only when a notice needs multiple
  sections (standalone notices render the title as `h2` and list views use `h3`,
  so body headings start at `h4`).
- **Dates & times in body**: use ISO dates (`YYYY-MM-DD`) and 24-hour UTC times,
  optionally followed by German local time in parentheses, e.g.
  `01:00 UTC (02:00 CET)`.
- **Links**: link the source PR, issue, or migration guide (inline or at the end
  as a "more details" link for short notices).
- **Alerts**: GitHub blockquote alerts (`> [!NOTE]`, `> [!WARNING]`, etc.) are
  supported.

## 4. Format and verify

1. Format the notice with `deno fmt src/data/notices/<year>/<num>.md`.
2. Run `npm run build` and check that `/notices/<year>/<num>/` builds cleanly
   and `dist/notices/rss.xml` has a valid `<pubDate>`.
