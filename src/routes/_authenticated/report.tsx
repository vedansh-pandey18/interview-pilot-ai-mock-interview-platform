import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CheckCircle2, AlertTriangle, Sparkle } from "lucide-react";
import { loadSession, type StoredSession } from "@/lib/session-store";
import { entryToReport } from "@/lib/history-store";
import { getInterview } from "@/lib/interviews.service";

export const Route = createFileRoute("/_authenticated/report")({
  validateSearch: (search: Record<string, unknown>) => ({
    id: typeof search.id === "string" ? search.id : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Your Report Card — InterviewPilot" },
      {
        name: "description",
        content:
          "Per-question scores, strengths, weaknesses and a model answer from your mock interview.",
      },
      { property: "og:title", content: "Your Report Card — InterviewPilot" },
      {
        property: "og:description",
        content: "Per-question scores, strengths, weaknesses and a model answer.",
      },
    ],
  }),
  component: ReportPage,
});

function ReportPage() {
  const [session, setSession] = useState<StoredSession | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const { id } = Route.useSearch();

  useEffect(() => {
    let cancelled = false;
    if (id) {
      setSession(undefined);
      getInterview(id)
        .then((entry) => {
          if (cancelled) return;
          setSession(
            entry ? { roleTitle: entry.roleTitle, report: entryToReport(entry) } : null,
          );
        })
        .catch((e: Error) => {
          if (cancelled) return;
          setError(e.message);
          setSession(null);
        });
      return () => {
        cancelled = true;
      };
    }
    setSession(loadSession());
  }, [id]);

  if (session === undefined) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background">
        <p className="animate-pulse text-sm text-muted-foreground">Loading your report…</p>
      </main>
    );
  }

  if (!session) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6">
        <div className="text-center">
          <h1 className="text-2xl font-semibold">{error ? "Couldn't load this report" : "No report yet"}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {error ?? "Complete a mock interview to see your report card."}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              to="/"
              className="inline-flex rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
            >
              Start an interview
            </Link>
            <Link
              to="/dashboard"
              className="inline-flex rounded-lg border border-border px-5 py-2.5 text-sm font-semibold text-foreground"
            >
              View dashboard
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const { report, roleTitle } = session;
  const modelAnswers =
    report.modelAnswers?.length
      ? report.modelAnswers
      : report.modelAnswer
        ? [report.modelAnswer]
        : [];

  return (
    <main className="min-h-screen bg-background pb-20">
      <header className="bg-navy text-navy-foreground">
        <div className="mx-auto max-w-3xl px-6 py-10">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold">
            {roleTitle} · Report card
          </p>
          <div className="mt-5 flex flex-wrap items-end gap-6">
            <div>
              <span className="font-display text-6xl font-semibold leading-none">
                {Math.round(report.overallScore)}
              </span>
              <span className="ml-1 text-lg text-navy-foreground/60">/100</span>
            </div>
            <p className="max-w-md flex-1 text-sm leading-relaxed text-navy-foreground/75">
              {report.summary}
            </p>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-3xl px-6 pt-12">
        <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          Question scores
        </h2>
        <div className="mt-5 space-y-4">
          {report.perQuestion.map((q, i) => (
            <article
              key={i}
              className="rounded-xl border border-border bg-card p-5 shadow-panel"
            >
              <div className="flex items-start justify-between gap-4">
                <h3 className="text-base font-semibold leading-snug text-card-foreground">
                  {i + 1}. {q.question}
                </h3>
                <span className="shrink-0 rounded-full bg-secondary px-3 py-1 text-sm font-semibold text-secondary-foreground">
                  {q.score}/10
                </span>
              </div>
              <div className="mt-3 h-1.5 w-full rounded-full bg-secondary">
                <div
                  className="h-full rounded-full bg-navy"
                  style={{ width: `${Math.min(100, Math.max(0, q.score * 10))}%` }}
                />
              </div>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{q.feedback}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-3xl gap-5 px-6 pt-10 sm:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-5 shadow-panel">
          <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            <CheckCircle2 className="h-4 w-4 text-navy" /> Strengths
          </h2>
          <ul className="mt-4 space-y-3">
            {report.strengths.map((s, i) => (
              <li key={i} className="text-sm leading-relaxed text-card-foreground">
                {s}
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-xl border border-border bg-card p-5 shadow-panel">
          <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            <AlertTriangle className="h-4 w-4 text-gold" /> To improve
          </h2>
          <ul className="mt-4 space-y-3">
            {report.weaknesses.map((s, i) => (
              <li key={i} className="text-sm leading-relaxed text-card-foreground">
                {s}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-6 pt-10">
        <div className="space-y-5">
          {modelAnswers.map((m, i) => (
            <div key={i} className="rounded-xl bg-navy p-6 text-navy-foreground shadow-lift">
              <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.16em] text-gold">
                <Sparkle className="h-4 w-4" />
                {modelAnswers.length > 1
                  ? `Model answer ${i + 1} of ${modelAnswers.length}`
                  : "Model answer"}
              </h2>
              <p className="mt-4 text-base font-semibold leading-snug">{m.question}</p>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-navy-foreground/80">
                {m.answer}
              </p>
            </div>
          ))}
        </div>
        <div className="mt-8 flex justify-center gap-3">
          <Link
            to="/"
            className="rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            Practise another role
          </Link>
          <Link
            to="/dashboard"
            className="rounded-lg border border-border px-6 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-secondary"
          >
            Dashboard
          </Link>
        </div>
      </section>
    </main>
  );
}