export type InterviewQuestionKind = "main" | "followup" | "final";

export function nextMainQuestionIndex(
  current: number,
  responseKind: InterviewQuestionKind,
  hasExplicitQuestionKind: boolean,
  total = 5,
): number {
  if (responseKind !== "main" || !hasExplicitQuestionKind) return current;
  return Math.min(current + 1, total);
}