import type { ChatMessage, InterviewReport } from "./interview.functions";

export type HistoryEntry = {
  id: string;
  /** ISO timestamp of when the interview finished. */
  date: string;
  roleId: string;
  roleTitle: string;
  overallScore: number;
  perQuestion: { question: string; score: number; feedback: string }[];
  strengths: string[];
  weaknesses: string[];
  modelAnswers: { question: string; answer: string }[];
  summary: string;
  /** Full transcript, kept for future replay/analysis features. */
  conversationHistory?: ChatMessage[];
  durationSeconds?: number;
};

export function entryToReport(entry: HistoryEntry): InterviewReport {
  return {
    overallScore: entry.overallScore,
    summary: entry.summary,
    perQuestion: entry.perQuestion,
    strengths: entry.strengths,
    weaknesses: entry.weaknesses,
    modelAnswers: entry.modelAnswers,
  };
}

export type Analytics = {
  total: number;
  average: number;
  highest: number;
  mostPracticedRole: string;
  mostRecent: HistoryEntry | null;
  bestRole: string;
  weakestRole: string;
  mostImprovedSkill: string;
  mostCommonWeakness: string;
  suggestedFocus: string;
};

function topKey(counts: Map<string, number>, lowest = false): string {
  let best: [string, number] | null = null;
  for (const pair of counts) {
    if (!best || (lowest ? pair[1] < best[1] : pair[1] > best[1])) best = pair;
  }
  return best?.[0] ?? "—";
}

/** Reduces a strength/weakness sentence to a short comparable skill phrase. */
function skillKey(text: string): string {
  const cleaned = text.replace(/[^a-zA-Z0-9 ]+/g, " ").trim();
  return cleaned.split(/\s+/).slice(0, 4).join(" ").toLowerCase();
}

function label(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function computeAnalytics(history: HistoryEntry[]): Analytics {
  if (!history.length) {
    return {
      total: 0,
      average: 0,
      highest: 0,
      mostPracticedRole: "—",
      mostRecent: null,
      bestRole: "—",
      weakestRole: "—",
      mostImprovedSkill: "—",
      mostCommonWeakness: "—",
      suggestedFocus: "—",
    };
  }

  const scores = history.map((h) => h.overallScore);
  const roleCounts = new Map<string, number>();
  const roleTotals = new Map<string, { sum: number; n: number }>();
  const strengthCounts = new Map<string, number>();
  const weaknessCounts = new Map<string, number>();

  for (const h of history) {
    roleCounts.set(h.roleTitle, (roleCounts.get(h.roleTitle) ?? 0) + 1);
    const t = roleTotals.get(h.roleTitle) ?? { sum: 0, n: 0 };
    roleTotals.set(h.roleTitle, { sum: t.sum + h.overallScore, n: t.n + 1 });
    for (const s of h.strengths) strengthCounts.set(skillKey(s), (strengthCounts.get(skillKey(s)) ?? 0) + 1);
    for (const w of h.weaknesses) weaknessCounts.set(skillKey(w), (weaknessCounts.get(skillKey(w)) ?? 0) + 1);
  }

  const roleAverages = new Map(
    [...roleTotals].map(([role, t]) => [role, t.sum / t.n] as [string, number]),
  );

  // "Most improved": a skill that shows up as a weakness earlier and a strength later.
  const ordered = [...history].sort((a, b) => a.date.localeCompare(b.date));
  let improved = "—";
  for (const h of [...ordered].reverse()) {
    const earlierWeak = new Set(
      ordered
        .filter((e) => e.date < h.date)
        .flatMap((e) => e.weaknesses.map(skillKey)),
    );
    const hit = h.strengths.map(skillKey).find((s) => earlierWeak.has(s));
    if (hit) {
      improved = label(hit);
      break;
    }
  }
  if (improved === "—" && strengthCounts.size) improved = label(topKey(strengthCounts));

  const commonWeakness = weaknessCounts.size ? label(topKey(weaknessCounts)) : "—";
  const weakestQuestion = history
    .flatMap((h) => h.perQuestion)
    .sort((a, b) => a.score - b.score)[0];

  return {
    total: history.length,
    average: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
    highest: Math.max(...scores),
    mostPracticedRole: topKey(roleCounts),
    mostRecent: ordered[ordered.length - 1] ?? null,
    bestRole: topKey(roleAverages),
    weakestRole: topKey(roleAverages, true),
    mostImprovedSkill: improved,
    mostCommonWeakness: commonWeakness,
    suggestedFocus:
      commonWeakness !== "—"
        ? commonWeakness
        : weakestQuestion
          ? label(skillKey(weakestQuestion.question))
          : "—",
  };
}
