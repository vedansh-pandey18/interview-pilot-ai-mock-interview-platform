import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { callGatewayJson } from "./interview.server";

const StartInput = z.object({ roleTitle: z.string().min(1), focus: z.array(z.string()) });

export type InterviewQuestion = { id: number; text: string; seconds: number };

export const generateQuestions = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => StartInput.parse(data))
  .handler(async ({ data }) => {
    const result = await callGatewayJson<{ questions?: Array<{ text?: string; seconds?: number }> }>([
      {
        role: "system",
        content:
          "You are a senior technical interviewer. Return strict JSON only, shaped as " +
          '{"questions":[{"text":string,"seconds":number}]}. Exactly 5 questions, ordered easy to hard. ' +
          "Mix one behavioural and four role-specific technical questions. seconds is a realistic answer budget between 90 and 240.",
      },
      {
        role: "user",
        content: `Create a mock interview for the role: ${data.roleTitle}. Focus areas: ${data.focus.join(", ")}.`,
      },
    ]);

    const questions: InterviewQuestion[] = (result.questions ?? [])
      .filter((q) => typeof q.text === "string" && q.text.trim().length > 0)
      .slice(0, 5)
      .map((q, i) => ({
        id: i + 1,
        text: q.text!.trim(),
        seconds: Math.min(300, Math.max(60, Math.round(q.seconds ?? 150))),
      }));

    if (questions.length === 0) throw new Error("Could not generate questions. Please try again.");
    return { questions };
  });

const ReportInput = z.object({
  roleTitle: z.string().min(1),
  answers: z.array(
    z.object({
      question: z.string(),
      answer: z.string(),
      secondsUsed: z.number(),
      secondsAllowed: z.number(),
    }),
  ),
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
          "You are a strict but fair interview evaluator. Return strict JSON only, shaped as " +
          '{"overallScore":number,"summary":string,"perQuestion":[{"question":string,"score":number,"feedback":string}],' +
          '"strengths":[string],"weaknesses":[string],"modelAnswer":{"question":string,"answer":string}}. ' +
          "Scores are 0-10. Give 3 strengths and 3 weaknesses, each one short sentence. " +
          "modelAnswer is an exemplary answer (120-200 words) to the question the candidate handled worst. " +
          "Empty or very short answers must score 0-2. overallScore is 0-100.",
      },
      {
        role: "user",
        content: `Role: ${data.roleTitle}\n\nTranscript:\n${data.answers
          .map(
            (a, i) =>
              `Q${i + 1}: ${a.question}\nAnswer (${a.secondsUsed}s of ${a.secondsAllowed}s): ${a.answer || "(no answer given)"}`,
          )
          .join("\n\n")}`,
      },
    ]);

    return report;
  });