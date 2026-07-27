import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { callGatewayJson, callGatewayText } from "./interview.server";
import { buildSystemPrompt } from "./interview-prompt";

export type ChatMessage = { role: "user" | "assistant"; content: string };

const TurnInput = z.object({
  roleId: z.string().min(1),
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string(),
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
    const reply = await callGatewayText([
      { role: "system", content: buildSystemPrompt(data.roleId) },
      ...data.messages,
    ]);
    const tag = /<<\s*TYPE\s*:\s*([AB])\s*>>/i.exec(reply);
    const clean = reply.replace(/<<\s*TYPE\s*:\s*[AB]\s*>>/gi, "").trim();
    const questionType: "A" | "B" = (tag?.[1]?.toUpperCase() as "A" | "B") ?? inferType(clean);
    return {
      reply: clean,
      questionType,
      // Type A: conceptual/behavioural (3 min). Type B: coding/SQL (8 min).
      seconds: questionType === "B" ? 480 : 180,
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
  transcript: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string(),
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
      .map((m) => `${m.role === "user" ? "CANDIDATE" : "INTERVIEWER"}: ${m.content}`)
      .join("\n\n");

    const report = await callGatewayJson<InterviewReport>([
      {
        role: "system",
        content:
          "You convert an interviewer's written FINAL EVALUATION into strict JSON. Return JSON only, shaped as " +
          '{"overallScore":number,"summary":string,"perQuestion":[{"question":string,"score":number,"feedback":string}],' +
          '"strengths":[string],"weaknesses":[string],"modelAnswers":[{"question":string,"answer":string}]}. ' +
          "perQuestion MUST contain exactly one entry for EACH of the 5 interview questions that were asked, in order — never fewer. " +
          "Copy the content faithfully from the evaluation. If the evaluation omits a question, derive its score and one-line " +
          "justification from the full transcript provided. " +
          "strengths MUST contain exactly 2 items and weaknesses MUST contain exactly 2 items. " +
          "Per-question scores stay 0-10. overallScore is the average of the per-question scores scaled to 0-100. " +
          "summary is a two-sentence encouraging overview. " +
          "modelAnswers MUST contain one entry for EVERY question whose score equals the MINIMUM score across the 5 questions — " +
          "if several questions tie for the lowest score, include a model answer for each of them, in question order. " +
          "Write a strong model answer for any tied question the evaluation did not cover.",
      },
      {
        role: "user",
        content: `Role: ${data.roleTitle}\n\nFULL INTERVIEW TRANSCRIPT:\n${transcript}\n\nFINAL EVALUATION:\n${data.evaluation}`,
      },
    ]);

    const perQuestion = (report.perQuestion ?? []).slice(0, 5);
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
      perQuestion,
      strengths: (report.strengths ?? []).slice(0, 2),
      weaknesses: (report.weaknesses ?? []).slice(0, 2),
      modelAnswers,
    };
  });