import { Timer } from "lucide-react";

export function QuestionPanel({
  questionNumber,
  total,
  questionType,
  isFollowUp,
  question,
  timeLabel,
  loading,
}: {
  questionNumber: number;
  total: number;
  questionType: "A" | "B";
  isFollowUp: boolean;
  question: string;
  timeLabel: string;
  loading: boolean;
}) {
  return (
    <section className="flex h-full min-h-[200px] flex-col overflow-hidden rounded-xl border border-border border-l-4 border-l-gold bg-card p-4 shadow-panel sm:p-5 lg:min-h-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          Question
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 font-mono text-xs text-foreground">
          <Timer className="h-3.5 w-3.5" /> {timeLabel}
        </span>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <span className="font-display text-sm font-semibold text-foreground">
          Question {questionNumber} of {total}
        </span>
        <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          {questionType === "B" ? "Type B · Coding" : "Type A · Conceptual"}
        </span>
        {isFollowUp && (
          <span className="rounded-full bg-navy px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-gold">
            Follow-up
          </span>
        )}
      </div>

      <div className="mt-3 min-h-0 flex-1 overflow-y-auto pr-1">
        {loading ? (
          <p className="animate-pulse text-sm text-muted-foreground">
            Your interviewer is preparing questions…
          </p>
        ) : (
          <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-card-foreground lg:text-base">
            {question}
          </p>
        )}
      </div>
    </section>
  );
}
