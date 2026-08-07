# CODE INVESTIGATION

Files that actually exist (none of the guessed filenames do): the whole interview engine is
`src/routes/_authenticated/interview.$role.tsx` (single component, both modes),
`src/lib/interview.functions.ts` (server fns `interviewTurn`, `gradeInterview`),
`src/lib/interview-prompt.ts` (system prompt), `src/lib/main-question-state.ts` (counter helper),
`src/lib/interview.server.ts` (gateway calls), `src/hooks/use-speech-recognition.ts`,
`src/routes/_authenticated/report.tsx` (render only).
There is no `questions` array anywhere. There is no `nextQuestion()`. The conversation is a flat
`ChatMessage[]`.

## Bug 1 — Main vs Follow-up Questions

Status: CONFIRMED (with a different root cause than suspected)

### Actual State Flow
Realistic mode already has a single counter: `mainQuestionIndex` (`interview.$role.tsx:58`),
never derived from `messages.length`. Each assistant/user message is tagged with
`mainQuestionIndex` + `questionKind` when realistic. The counter only moves through
`nextMainQuestionIndex(...)` (`src/lib/main-question-state.ts`), which returns `current`
unless `responseKind === "main" && hasExplicitQuestionKind`.

`interviewTurn` derives that kind purely by regex over the model's plain-text reply:
`<<Q:MAIN>>` / `<<Q:FOLLOWUP>>` (`interview.functions.ts:56-67`). If no `Q:` tag is present,
`kind` falls back to `"main"` and `hasExplicitQuestionKind` is `false`.

So the app never mislabels a follow-up it is told about. It advances the counter exactly when
the model tags a message `<<Q:MAIN>>`. The model is the only classifier.

### Every Main Question Counter Update
1. `interview.$role.tsx:173` — `setMainQuestionIndex(1)` for the opening question (realistic only).
2. `interview.$role.tsx:301-308` + `:354` — `nextMainQuestionIndex(...)` after each submit.
That is all. Standard mode uses a separate counter, `answered` (lines 272/287), incremented on
every submit whose `currentKind !== "followup"`.

### Follow-up Handling
Follow-ups are not separate objects. They are ordinary messages in the same flat array, carrying
`mainQuestionIndex` = the parent index and `questionKind: "followup"`. That is already a stable
parent relationship (by index, not by id). Answering a follow-up leaves `mainQuestionIndex` alone.

### Report Grouping
`gradeInterview` flattens the transcript to text, annotating each message
`[MAIN QUESTION n]` / `[MAIN QUESTION n FOLLOW-UP]` (`interview.functions.ts:121-128`), then asks
the LLM for JSON with "exactly one entry per main question, fold follow-ups into the parent", and
finally does `perQuestion.slice(0, 5)`. Nothing computes groups in code — grouping is entirely the
grader model's judgement, and the annotation exists only in Realistic mode (Standard messages
carry no metadata). Note `interview.functions.ts:122` uses a truthy check on `m.mainQuestionIndex`;
harmless today only because indices start at 1.

### Root Cause
Two compounding causes, both in the model contract, not in the counter:
1. `interview-prompt.ts:85-93` tells the model "at most ONE short follow-up per main question".
   A second or third counter-question is therefore emitted as `<<Q:MAIN>>`, which legitimately
   advances `mainQuestionIndex` — the interview burns main slots on follow-ups and can end early.
2. When the model omits the `Q:` tag entirely, `kind` silently defaults to `"main"`; the counter
   does not move (good) but `currentKind` freezes (`:351`) and the grader annotation is wrong.

Answers to the specific questions: A) only on a tagged MAIN reply. B) no separate array exists.
C) no. D) yes — the annotated transcript is the grader's only structure. E) only via prompt text.
F) yes, `mainQuestionIndex` on each message; no `id`. G) plain text with inline machine tags, not
structured JSON. H) yes — one component, one `interviewTurn`; Standard simply omits the structured
fields. I) yes, if edits touch shared paths instead of the `realistic` branches.

---

## Bug 2 — Unanswered = 1/10

Status: CONFIRMED

### Actual Grading Flow
On timer expiry `submitRef.current(true)` runs a forced submit. `interview.$role.tsx:271` replaces
an empty answer with the literal string `"(no answer given)"` and sends it as a normal candidate
turn. No `skipped`/`timedOut` flag is attached, so nothing downstream can distinguish an empty
answer from a real one. The interviewer LLM writes the FINAL EVALUATION and `gradeInterview`
transcribes it into JSON.

There is no `score || 1`, no `Math.max(1, score)`, no clamping and no fallback score anywhere
(verified by search across `src/`). Scores are copied verbatim from the model.

### Root Cause
The grading prompt (`interview.functions.ts:135-153`) and the interviewer prompt never define a
zero case, and the placeholder `"(no answer given)"` is indistinguishable from a real answer in the
transcript, so the LLM applies its usual leniency floor of 1/10. The bug is a missing deterministic
rule, not arithmetic.

---

## Bug 3 — Voice Input

Status: NOT CONFIRMED (voice does not auto-submit)

### Actual Voice Flow
`use-speech-recognition.ts` `onresult` only calls the callback, which appends text and calls
`setInput` (`interview.$role.tsx:100-106`). `onend` only clears `recRef`/`listening`. `onerror`
only sets a message. The 6s silence timer (`armSilenceTimer`) calls `stopVoiceRef.current()`,
which is `stopVoice()` — stop only. `SpokenAnswerPanel` submits only from its Submit button.

### Does SpeechRecognition Automatically Submit?
NO. No path from `onresult` / `onend` / `onerror` / silence detection reaches `submitAnswer`.

### Timer Interaction
Yes — timer expiry is the real trigger: `interview.$role.tsx:196-199` fires
`submitRef.current(true)` when `remaining` hits 0, bypassing the short-answer confirmation.
`submitRef` is reassigned on every render (`:364`), so it closes over the current `input`; it is
not stale. But recognition stops after 6s of silence and is never restarted, so a candidate who
pauses and thinks past the deadline gets a forced submit of whatever is in the box — which reads
as "voice auto-submitted". Combined with Bug 1 (a follow-up eating a main slot), this looks like
random progression.

---

# PROPOSED FIX

## Fix 1 — Main/Follow-up Architecture
1. `src/lib/interview-prompt.ts` — change the follow-up section from "at most ONE" to "up to two
   or three follow-ups per main question, only when they add evaluative value", and state that ANY
   question that is not one of the five main questions MUST carry `<<Q:FOLLOWUP>>`. Also require
   the main question's own number in the tag: `<<Q:MAIN:n>>`. Why: the model is the classifier, so
   the contract must allow multiple follow-ups and be self-numbering. Risk: prompt-only; Standard
   mode strips the tags before display, so its behaviour is unchanged.
2. `src/lib/interview.functions.ts` (`interviewTurn`) — parse the optional `:n`, return
   `declaredMainIndex`, and treat a missing `Q:` tag as a continuation rather than a MAIN default.
   Why: removes the silent "untagged means main" assumption. Risk: `kind` also drives the `final`
   branch — keep FINAL EVALUATION detection first, unchanged.
3. `src/lib/main-question-state.ts` — accept the model-declared index and clamp it to `current` or
   `current + 1` (never a jump, never backwards). Why: one authoritative counter that cannot skip a
   slot. Risk: none outside Realistic mode; the helper is Realistic-only.
4. `src/lib/interview.functions.ts` (`gradeInterview`) — fix the truthy `m.mainQuestionIndex` check
   to `!= null`, build the five main-question groups in code from the transcript metadata, and pass
   the five main question texts to the grader explicitly so it fills scores instead of deciding
   grouping. Why: report structure stops depending on model judgement. Risk: Standard transcripts
   have no metadata — keep the current text-only path as the fallback when no message carries
   `mainQuestionIndex`.

## Fix 2 — Unanswered Questions
1. `src/routes/_authenticated/interview.$role.tsx` (`submitAnswer`) — keep the placeholder text in
   the conversation, but mark the message as unanswered (a boolean on `ChatMessage`) when the
   trimmed input is empty. No UI change.
2. `src/lib/interview.functions.ts` — carry the flag through the validators, annotate those turns
   `[NO ANSWER GIVEN]` in the grader transcript, instruct the grader that such a question scores
   `0`, and enforce it in code: any main question group with no non-empty candidate answer is
   forced to `score: 0`, then `overallScore` is recomputed from the final scores. Why: deterministic
   rather than model-dependent. Risk: `modelAnswers` picks the minimum score — real zeros change
   the weakest set, which is intended, and the existing tie logic already handles multiple minima.

## Fix 3 — Voice Input
NO CHANGE REQUIRED to the recognition hook or the answer panels — voice never submits.
One optional safeguard in `interview.$role.tsx`: if the timer expires while `listening` is true,
stop recognition and flush the transcript before submitting. `stopVoiceRef.current()` already runs
first inside `submitAnswer`, so this is a no-op in practice; include it only if verification shows
a dropped final phrase.

---

# FILES TO MODIFY
- `src/lib/interview-prompt.ts`
- `src/lib/interview.functions.ts`
- `src/lib/main-question-state.ts`
- `src/routes/_authenticated/interview.$role.tsx` (metadata on the submitted message only)

# FILES THAT MUST REMAIN UNCHANGED
`src/hooks/use-speech-recognition.ts`, `src/hooks/use-media-stream.ts`,
`src/components/interview/*` (permission gate, realistic stage, question panel, spoken answer),
`src/routes/_authenticated/report.tsx`, `dashboard.tsx`, `mode.$role.tsx`, `start.$role.tsx`,
`src/lib/history-store.ts`, `interviews.service.ts`, `resume-*.ts`, `session-store.ts`,
`mode-store.ts`, `src/styles.css`, all auth/Cloud integration files. No UI, styling or layout edits.

# REGRESSION RISKS
- Standard mode shares `submitAnswer`, `interviewTurn` and `gradeInterview`. All new structure stays
  behind the existing `realistic` / "metadata present" guards; Standard keeps using `answered` and
  the unstructured grader path.
- Prompt changes reach both modes. Tags are stripped before display so Standard output is unchanged,
  but a wider follow-up allowance makes Standard interviews longer — mitigated by keeping the
  five-main-question rule and the `answered`-based finish condition intact.
- Forcing zeros changes `overallScore` and therefore dashboard analytics for new interviews only;
  stored history is untouched.
- The code-built `perQuestion` must still return exactly five entries when the model returns fewer.

# VERIFICATION PLAN
Driven with Playwright against the running app, plus unit checks on the pure helpers:
1. Realistic run where the model asks two follow-ups on Q1 — the header and QuestionPanel keep
   reading "Question 1 of 5" and show the follow-up badge across both.
2. The run reaches a fifth tagged MAIN question before any FINAL EVALUATION.
3. The report renders exactly five question cards.
4. Inspect the stored conversation: every follow-up message carries the parent's index.
5. Let the timer expire with an empty box on one main question; that card scores 0/10.
6. The other four answered questions keep their normal model-assigned scores.
7. Speak, then edit the transcript text and confirm the edit persists until Submit.
8. Confirm no turn request fires on speech end or after the silence timeout.
9. Confirm timer expiry submits the exact current transcript, then resets for the next question.
10. Run a full Standard-mode interview: chat layout, Enter-to-submit, "Question X of 5" from
    `answered`, five-question report — identical to today.