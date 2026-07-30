import { supabase } from "@/integrations/supabase/client";
import type { ChatMessage, InterviewReport } from "./interview.functions";
import type { HistoryEntry } from "./history-store";

/** One stored interview, as returned by the database. */
type InterviewRow = {
  id: string;
  role: string;
  role_title: string | null;
  conversation_history: unknown;
  overall_score: number;
  question_scores: unknown;
  strengths: unknown;
  weaknesses: unknown;
  model_answers: unknown;
  interview_report: unknown;
  interview_duration: number;
  created_at: string;
};

function arr<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function rowToEntry(row: InterviewRow): HistoryEntry {
  const report = (row.interview_report ?? {}) as Partial<InterviewReport>;
  return {
    id: row.id,
    date: row.created_at,
    roleId: row.role,
    roleTitle: row.role_title ?? row.role,
    overallScore: Math.round(Number(row.overall_score) || 0),
    perQuestion: arr(row.question_scores),
    strengths: arr(row.strengths),
    weaknesses: arr(row.weaknesses),
    modelAnswers: arr(row.model_answers),
    summary: report.summary ?? "",
    conversationHistory: arr<ChatMessage>(row.conversation_history),
    durationSeconds: row.interview_duration ?? 0,
  };
}

function friendly(message: string): Error {
  if (/fetch|network/i.test(message))
    return new Error("We couldn't reach the server. Check your connection and try again.");
  if (/jwt|token|session|auth/i.test(message))
    return new Error("Your session expired. Please sign in again.");
  return new Error(message || "Something went wrong. Please try again.");
}

const COLUMNS =
  "id, role, role_title, conversation_history, overall_score, question_scores, strengths, weaknesses, model_answers, interview_report, interview_duration, created_at";

/** All interviews for the signed-in user, newest first. */
export async function listInterviews(): Promise<HistoryEntry[]> {
  const { data, error } = await supabase
    .from("interviews")
    .select(COLUMNS)
    .order("created_at", { ascending: false });
  if (error) throw friendly(error.message);
  return (data as unknown as InterviewRow[]).map(rowToEntry);
}

export async function getInterview(id: string): Promise<HistoryEntry | null> {
  const { data, error } = await supabase
    .from("interviews")
    .select(COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (error) throw friendly(error.message);
  return data ? rowToEntry(data as unknown as InterviewRow) : null;
}

/** Persists a finished interview. Resume text and audio are never stored. */
export async function saveInterview(input: {
  roleId: string;
  roleTitle: string;
  report: InterviewReport;
  conversation: ChatMessage[];
  durationSeconds: number;
}): Promise<HistoryEntry> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Your session expired. Please sign in again.");

  const modelAnswers =
    input.report.modelAnswers ?? (input.report.modelAnswer ? [input.report.modelAnswer] : []);

  const { data, error } = await supabase
    .from("interviews")
    .insert({
      user_id: auth.user.id,
      role: input.roleId,
      role_title: input.roleTitle,
      conversation_history: input.conversation as unknown as never,
      overall_score: Math.round(input.report.overallScore ?? 0),
      question_scores: (input.report.perQuestion ?? []) as unknown as never,
      strengths: (input.report.strengths ?? []) as unknown as never,
      weaknesses: (input.report.weaknesses ?? []) as unknown as never,
      model_answers: modelAnswers as unknown as never,
      interview_report: input.report as unknown as never,
      interview_duration: Math.max(0, Math.round(input.durationSeconds)),
    })
    .select(COLUMNS)
    .single();

  if (error) throw friendly(error.message);
  return rowToEntry(data as unknown as InterviewRow);
}

export async function deleteInterview(id: string): Promise<void> {
  const { error } = await supabase.from("interviews").delete().eq("id", id);
  if (error) throw friendly(error.message);
}

/** Updates editable metadata (currently the displayed role title). */
export async function updateInterview(
  id: string,
  patch: { roleTitle?: string },
): Promise<void> {
  const { error } = await supabase
    .from("interviews")
    .update({ role_title: patch.roleTitle })
    .eq("id", id);
  if (error) throw friendly(error.message);
}