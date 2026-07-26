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
    return { reply };
  });

const ReportInput = z.object({
  roleTitle: z.string().min(1),
  evaluation: z.string().min(1),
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
  modelAnswer: { question: string; answer: string };
};

export const gradeInterview = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => ReportInput.parse(data))
  .handler(async ({ data }) => {
    const report = await callGatewayJson<InterviewReport>([
      {
        role: "system",
        content:
          "You convert an interviewer's written FINAL EVALUATION into strict JSON. Return JSON only, shaped as " +
          '{"overallScore":number,"summary":string,"perQuestion":[{"question":string,"score":number,"feedback":string}],' +
          '"strengths":[string],"weaknesses":[string],"modelAnswer":{"question":string,"answer":string}}. ' +
          "Copy the content faithfully from the evaluation — do not invent new scores, strengths, weaknesses or answers. " +
          "Per-question scores stay 0-10. overallScore is the average of the per-question scores scaled to 0-100. " +
          "summary is a two-sentence encouraging overview. modelAnswer is the weakest-answer model response and its question.",
      },
      {
        role: "user",
        content: `Role: ${data.roleTitle}\n\nFINAL EVALUATION:\n${data.evaluation}`,
      },
    ]);

    return report;
  });