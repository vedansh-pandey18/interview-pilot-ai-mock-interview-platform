# Fix Bug 1 — follow-ups counted as new main questions

Scope: prompt classification rules + the untagged-response default. No architecture changes, no UI changes, Standard Mode untouched.

## What's wrong today

- `src/lib/interview-prompt.ts` (FOLLOW-UP QUESTIONS section) says "at most ONE short follow-up per main question". When the interviewer asks a second probing question, the model has no valid tag for it, so it tags it `<<Q:MAIN>>` and the counter jumps.
- `src/lib/interview.functions.ts` maps any reply without a `<<Q:...>>` tag to `kind: "main"`. Realistic Mode already guards the counter with `hasExplicitQuestionKind`, but the `kind` value itself is still reported as "main" and drives `currentKind`/timer/turn-state, so an untagged probe is treated as a main turn.

## Changes

1. `src/lib/interview-prompt.ts`
   - Replace the "at most ONE follow-up" rule with: multiple follow-ups per main question are allowed when they genuinely deepen the evaluation (soft cap ~3, no filler).
   - Add explicit classification rules:
     - `<<Q:MAIN>>` only for a brand-new main interview question (one of the five).
     - `<<Q:FOLLOWUP>>` for every follow-up, counter-question, clarification, probe, or deeper question about the CURRENT main question — including the 2nd and 3rd such question.
     - "Another question" is never by itself a reason to use `<<Q:MAIN>>`.
   - Keep the existing rules: no follow-up after the 5th main answer, tag on the last line only, no tag on the FINAL EVALUATION.

2. `src/lib/interview.functions.ts`
   - Untagged, non-final replies resolve to `kind: "followup"` instead of `"main"`, so they never consume a main slot on any path.
   - `hasExplicitQuestionKind` and the FINAL EVALUATION detection stay exactly as they are.

Nothing else changes: `mainQuestionIndex` remains the single source of truth, `nextMainQuestionIndex` is untouched, and the Standard Mode path (which sends no `mainQuestionIndex` and gets no structured state message) keeps its current behaviour.

## Verification

Drive Realistic Mode in the browser through Main Q1 → follow-up → follow-up → Main Q2 and confirm the header reads "Question 1 of 5" across all Q1 turns and flips to "Question 2 of 5" only on the new main question, then confirm the run still reaches "Question 5 of 5" and the final report has exactly 5 scored questions.
