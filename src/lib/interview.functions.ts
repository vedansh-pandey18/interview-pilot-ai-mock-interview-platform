import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { callGatewayJson, callGatewayText } from "./interview.server";
import { buildSystemPrompt } from "./interview-prompt";

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  /** Realistic-mode structure used by the UI and grader; omitted in Standard mode. */
  mainQuestionIndex?: number;
  questionKind?: "main" | "followup" | "final";
  /** True when the candidate submitted no meaningful answer for this turn. */
  unanswered?: boolean;
};

const TurnInput = z.object({
  roleId: z.string().min(1),
  resumeText: z.string().max(20000).optional(),
  mainQuestionIndex: z.number().int().min(0).max(5).optional(),
  currentQuestionKind: z.enum(["main", "followup"]).optional(),
  /** Type of the question just answered — a follow-up inherits its parent's type. */
  currentQuestionType: z.enum(["A", "B"]).optional(),
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string(),
        mainQuestionIndex: z.number().int().min(0).max(5).optional(),
        questionKind: z.enum(["main", "followup", "final"]).optional(),
        unanswered: z.boolean().optional(),
      }),
    )
    .min(1),
});

/**
 * Sends the FULL conversation (system prompt + every prior assistant/user turn)
 * to the model on every request and returns the interviewer's next message.
 */
export const interviewTurn = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => TurnInput.parse(data))
  .handler(async ({ data }) => {
    const structuredState = data.mainQuestionIndex === undefined
      ? []
      : [{
          role: "system" as const,
          content:
            data.mainQuestionIndex === 0
              ? "APPLICATION STATE: No main question has started. Ask MAIN question 1 now and tag it <<Q:MAIN>>."
              : `APPLICATION STATE: The candidate has just answered ${data.currentQuestionKind === "followup" ? "a FOLLOW-UP for" : "MAIN"} question ${data.mainQuestionIndex}. ` +
                (data.mainQuestionIndex === 5
                  ? "Do not ask another main question. Produce the FINAL EVALUATION now."
                  : `A follow-up remains part of main question ${data.mainQuestionIndex} and MUST use <<Q:FOLLOWUP>>. If moving on, ask MAIN question ${data.mainQuestionIndex + 1} and use <<Q:MAIN>>. Never announce a different main-question number.`),
        }];
    const reply = await callGatewayText([
      { role: "system", content: buildSystemPrompt(data.roleId, data.resumeText) },
      ...structuredState,
      ...data.messages.map(({ role, content }) => ({ role, content })),
    ]);
    const tag = /<<\s*TYPE\s*:\s*([AB])\s*>>/i.exec(reply);
    const kindTag = /<<\s*Q\s*:\s*(MAIN|FOLLOWUP)\s*>>/i.exec(reply);
    const clean = reply
      .replace(/<<\s*TYPE\s*:\s*[AB]\s*>>/gi, "")
      .replace(/<<\s*Q\s*:\s*(?:MAIN|FOLLOWUP)\s*>>/gi, "")
      .trim();
    const taggedType: "A" | "B" = (tag?.[1]?.toUpperCase() as "A" | "B") ?? inferType(clean);
    const isFinal = !tag && !kindTag && /FINAL EVALUATION/i.test(clean);
    // Realistic mode (structured state) is the only caller that tracks main
    // questions, so only there does an untagged reply fall back to "followup"
    // instead of silently consuming a main-question slot.
    const untaggedKind: "main" | "followup" =
      data.mainQuestionIndex === undefined ? "main" : "followup";
    const kind: "main" | "followup" | "final" = isFinal
      ? "final"
      : kindTag
        ? kindTag[1]!.toUpperCase() === "FOLLOWUP"
          ? "followup"
          : "main"
        : untaggedKind;
    // A follow-up belongs to its parent main question: if the parent was a
    // coding/SQL (Type B) question, the follow-up stays Type B.
    const questionType: "A" | "B" =
      kind === "followup" && data.currentQuestionType === "B" ? "B" : taggedType;
    return {
      reply: clean,
      questionType,
      kind,
      hasExplicitQuestionKind: Boolean(kindTag),
      // Type A: conceptual/behavioural (3 min). Type B: coding/SQL (8 min).
      // Follow-ups: 1.5 min conceptual, 4 min for coding/SQL.
      seconds:
        kind === "followup"
          ? questionType === "B"
            ? 240
            : 90
          : questionType === "B"
            ? 480
            : 180,
    };
  });

const CODE_HINTS =
  /\b(sql|query|select\s|join\b|write\s+(a\s+)?(function|program|code|script|query)|implement|algorithm|pseudocode|snippet|debug\s+(this|the)\s+code|time complexity|big-?o)\b/i;

function inferType(text: string): "A" | "B" {
  return CODE_HINTS.test(text) ? "B" : "A";
}

const ReportInput = z.object({
  roleTitle: z.string().min(1),
  evaluation: z.string().min(1),
  resumeText: z.string().max(20000).optional(),
  transcript: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string(),
        mainQuestionIndex: z.number().int().min(0).max(5).optional(),
        questionKind: z.enum(["main", "followup", "final"]).optional(),
        unanswered: z.boolean().optional(),
      }),
    )
    .min(1),
});

export type QuestionScore = {
  question: string;
  score: number;
  feedback: string;
};

export type InterviewReport = {
  overallScore: number;
  summary: string;
  perQuestion: QuestionScore[];
  strengths: string[];
  weaknesses: string[];
  modelAnswers: { question: string; answer: string }[];
  /** Legacy single-answer field kept for older stored sessions. */
  modelAnswer?: { question: string; answer: string };
};

export const gradeInterview = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => ReportInput.parse(data))
  .handler(async ({ data }) => {
    const transcript = data.transcript
      .map((m) => {
        const structure = m.mainQuestionIndex
          ? ` [MAIN QUESTION ${m.mainQuestionIndex}${m.questionKind === "followup" ? " FOLLOW-UP" : ""}]`
          : "";
        const flag = m.role === "user" && m.unanswered ? " [UNANSWERED — NO ANSWER PROVIDED]" : "";
        return `${m.role === "user" ? "CANDIDATE" : "INTERVIEWER"}${structure}${flag}: ${m.content}`;
      })
      .join("\n\n");
    const resume = (data.resumeText ?? "").trim().slice(0, 12000);

    const report = await callGatewayJson<InterviewReport>([
      {
        role: "system",
        content:
          "You convert an interviewer's written FINAL EVALUATION into strict JSON. Return JSON only, shaped as " +
          '{"overallScore":number,"summary":string,"perQuestion":[{"question":string,"score":number,"feedback":string}],' +
          '"strengths":[string],"weaknesses":[string],"modelAnswers":[{"question":string,"answer":string}]}. ' +
          "perQuestion MUST contain exactly one entry for EACH of the 5 interview questions that were asked, in order — never fewer. " +
          "The transcript may also contain FOLLOW-UP / clarification questions. Follow-ups are NOT main questions: never score them " +
          "separately and never output more than 5 entries. Instead, fold a follow-up and its answer into the score and feedback of the " +
          "MAIN question it belongs to (the most recent main question before it). " +
          "Copy the content faithfully from the evaluation. If the evaluation omits a question, derive its score and one-line " +
          "justification from the full transcript provided. " +
          "strengths MUST contain exactly 2 items and weaknesses MUST contain exactly 2 items. " +
          "Per-question scores stay 0-10. overallScore is the average of the per-question scores scaled to 0-100. " +
          "summary is a two-sentence encouraging overview. " +
          "modelAnswers MUST contain one entry for EVERY question whose score equals the MINIMUM score across the 5 questions — " +
          "if several questions tie for the lowest score, include a model answer for each of them, in question order. " +
          "Write a strong model answer for any tied question the evaluation did not cover. " +
          (resume
            ? "A candidate resume is provided: where relevant, connect feedback to resume facts (alignment or gaps). " +
              "Never invent resume details not present in the resume text."
            : "No resume was provided: never reference or invent resume details."),
      },
      {
        role: "user",
        content:
          `Role: ${data.roleTitle}\n\n` +
          (resume ? `CANDIDATE RESUME:\n"""\n${resume}\n"""\n\n` : "") +
          `FULL INTERVIEW TRANSCRIPT:\n${transcript}\n\nFINAL EVALUATION:\n${data.evaluation}`,
      },
    ]);

    const perQuestion = (report.perQuestion ?? []).slice(0, 5);

    // Deterministic rule: a main question with no meaningful answer scores 0/10.
    // The LLM never decides this.
    const unansweredMains = new Set<number>();
    let ordinal = 0;
    for (const [i, m] of data.transcript.entries()) {
      if (m.role !== "user") continue;
      if (i === 0) continue; // opening "Start the interview." message
      if (m.questionKind === "followup") continue;
      const index = m.mainQuestionIndex ?? ++ordinal;
      if (m.unanswered) unansweredMains.add(index);
    }
    for (const index of unansweredMains) {
      const entry = perQuestion[index - 1];
      if (entry) {
        entry.score = 0;
        entry.feedback = "No answer was given for this question.";
      }
    }

    let modelAnswers = report.modelAnswers ?? (report.modelAnswer ? [report.modelAnswer] : []);

    // Guarantee every question tied at the lowest score is represented.
    if (perQuestion.length) {
      const min = Math.min(...perQuestion.map((q) => q.score));
      const weakest = perQuestion.filter((q) => q.score === min);
      const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().slice(0, 60);
      const covered = new Set(modelAnswers.map((m) => norm(m.question)));
      const missing = weakest.filter((q) => !covered.has(norm(q.question)));

      if (missing.length) {
        const extra = await callGatewayJson<{
          modelAnswers: { question: string; answer: string }[];
        }>([
          {
            role: "system",
            content:
              "You write model interview answers. Return JSON only, shaped as " +
              '{"modelAnswers":[{"question":string,"answer":string}]} with exactly one entry per question given, ' +
              "in the same order. Each answer is a strong, concise response an excellent candidate would give.",
          },
          {
            role: "user",
            content: `Role: ${data.roleTitle}\n\nWrite model answers for these questions:\n${missing
              .map((q, i) => `${i + 1}. ${q.question}`)
              .join("\n")}`,
          },
        ]);
        modelAnswers = [...modelAnswers, ...(extra.modelAnswers ?? [])];
      }

      // Keep only weakest-question answers, ordered by question order.
      const order = new Map(weakest.map((q, i) => [norm(q.question), i]));
      const filtered = modelAnswers.filter((m) => order.has(norm(m.question)));
      modelAnswers = (filtered.length ? filtered : modelAnswers).sort(
        (a, b) => (order.get(norm(a.question)) ?? 0) - (order.get(norm(b.question)) ?? 0),
      );
    }

    return {
      ...report,
      overallScore: perQuestion.length
        ? Math.round(
            (perQuestion.reduce((sum, q) => sum + (q.score ?? 0), 0) / perQuestion.length) * 10,
          )
        : report.overallScore,
      perQuestion,
      strengths: (report.strengths ?? []).slice(0, 2),
      weaknesses: (report.weaknesses ?? []).slice(0, 2),
      modelAnswers,
    };
  });