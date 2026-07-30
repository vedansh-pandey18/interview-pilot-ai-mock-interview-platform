import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, LineChart, Target, TrendingUp } from "lucide-react";
import { computeAnalytics, type HistoryEntry } from "@/lib/history-store";
import { deleteInterview, listInterviews } from "@/lib/interviews.service";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Interview Dashboard — InterviewPilot" },
      {
        name: "description",
        content:
          "Review past mock interviews, track average and best scores, and see recurring strengths and weaknesses across roles.",
      },
      { property: "og:title", content: "Interview Dashboard — InterviewPilot" },
      {
        property: "og:description",
        content: "Past mock interviews, score trends and recurring strengths and weaknesses.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DashboardPage,
});

const SCORE_BANDS = [
  { id: "all", label: "Any score", test: () => true },
  { id: "high", label: "80+", test: (s: number) => s >= 80 },
  { id: "mid", label: "50–79", test: (s: number) => s >= 50 && s < 80 },
  { id: "low", label: "Under 50", test: (s: number) => s < 50 },
] as const;

function formatDate(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function DashboardPage() {
  const [history, setHistory] = useState<HistoryEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [role, setRole] = useState("all");
  const [from, setFrom] = useState("");
  const [band, setBand] = useState<string>("all");

  useEffect(() => {
    let cancelled = false;
    listInterviews()
      .then((rows) => {
        if (!cancelled) setHistory(rows);
      })
      .catch((e: Error) => {
        if (cancelled) return;
        setError(e.message);
        setHistory([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleDelete(id: string) {
    setDeleting(id);
    setError(null);
    try {
      await deleteInterview(id);
      setHistory((prev) => (prev ?? []).filter((h) => h.id !== id));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setDeleting(null);
    }
  }

  const roles = useMemo(
    () => Array.from(new Set((history ?? []).map((h) => h.roleTitle))),
    [history],
  );

  const filtered = useMemo(() => {
    const test = SCORE_BANDS.find((b) => b.id === band)?.test ?? (() => true);
    return (history ?? []).filter(
      (h) =>
        (role === "all" || h.roleTitle === role) &&
        (!from || h.date.slice(0, 10) >= from) &&
        test(h.overallScore),
    );
  }, [history, role, from, band]);

  const stats = useMemo(() => computeAnalytics(history ?? []), [history]);

  if (history === null)
    return (
      <main className="flex min-h-screen items-center justify-center bg-background">
        <p className="animate-pulse text-sm text-muted-foreground">Loading your interviews…</p>
      </main>
    );

  return (
    <main className="min-h-screen bg-background pb-20">
      <header className="bg-navy text-navy-foreground">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
          <Link to="/" className="font-display text-lg font-semibold tracking-tight">
            Interview<span className="text-gold">Pilot</span>
          </Link>
          <Link
            to="/"
            className="text-sm font-semibold text-navy-foreground/80 transition-colors hover:text-gold"
          >
            New interview
          </Link>
        </div>
        <div className="mx-auto max-w-5xl px-6 pb-12 pt-4">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold">
            Your progress
          </p>
          <h1 className="mt-3 text-3xl font-semibold sm:text-4xl">Interview dashboard</h1>
        </div>
      </header>

      {error && (
        <div className="mx-auto mt-6 max-w-5xl px-6">
          <p className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-foreground">
            {error}
          </p>
        </div>
      )}

      {history.length === 0 ? (
        <section className="mx-auto max-w-3xl px-6 py-24 text-center">
          <h2 className="text-2xl font-semibold text-foreground">No interviews yet</h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
            Finish your first mock interview and this dashboard will fill up with scores, trends
            and the skills worth practising next.
          </p>
          <Link
            to="/"
            className="mt-7 inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            Start your first interview
            <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      ) : (
        <>
          <section className="mx-auto max-w-5xl px-6 pt-12">
            <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              <LineChart className="h-4 w-4 text-navy" /> Performance
            </h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "Average score", value: `${stats.average}/100` },
                { label: "Highest score", value: `${stats.highest}/100` },
                { label: "Interviews completed", value: String(stats.total) },
                { label: "Most practised role", value: stats.mostPracticedRole },
                { label: "Best performing role", value: stats.bestRole },
                { label: "Weakest performing role", value: stats.weakestRole },
                {
                  label: "Most recent interview",
                  value: stats.mostRecent
                    ? `${stats.mostRecent.roleTitle} · ${formatDate(stats.mostRecent.date)}`
                    : "—",
                },
              ].map((s) => (
                <div
                  key={s.label}
                  className="rounded-xl border border-border bg-card p-5 shadow-panel"
                >
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    {s.label}
                  </p>
                  <p className="mt-2 text-lg font-semibold leading-snug text-card-foreground">
                    {s.value}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="mx-auto max-w-5xl px-6 pt-10">
            <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              <TrendingUp className="h-4 w-4 text-navy" /> Skill trend
            </h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              {[
                { label: "Most improved skill", value: stats.mostImprovedSkill },
                { label: "Most common weakness", value: stats.mostCommonWeakness },
                { label: "Suggested focus area", value: stats.suggestedFocus },
              ].map((s) => (
                <div key={s.label} className="rounded-xl bg-navy p-5 text-navy-foreground shadow-lift">
                  <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-gold">
                    <Target className="h-3.5 w-3.5" /> {s.label}
                  </p>
                  <p className="mt-2 text-base font-semibold leading-snug">{s.value}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="mx-auto max-w-5xl px-6 pt-12">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                Interview history
              </h2>
              <div className="flex flex-wrap items-center gap-3">
                <label className="text-xs font-medium text-muted-foreground">
                  Role
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="ml-2 rounded-lg border border-border bg-card px-3 py-1.5 text-sm text-foreground"
                  >
                    <option value="all">All roles</option>
                    {roles.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-xs font-medium text-muted-foreground">
                  From
                  <input
                    type="date"
                    value={from}
                    onChange={(e) => setFrom(e.target.value)}
                    className="ml-2 rounded-lg border border-border bg-card px-3 py-1.5 text-sm text-foreground"
                  />
                </label>
                <label className="text-xs font-medium text-muted-foreground">
                  Score
                  <select
                    value={band}
                    onChange={(e) => setBand(e.target.value)}
                    className="ml-2 rounded-lg border border-border bg-card px-3 py-1.5 text-sm text-foreground"
                  >
                    {SCORE_BANDS.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            {filtered.length === 0 ? (
              <p className="mt-8 text-sm text-muted-foreground">
                No interviews match these filters.
              </p>
            ) : (
              <div className="mt-6 grid gap-5 md:grid-cols-2">
                {filtered.map((h) => (
                  <article
                    key={h.id}
                    className="flex flex-col rounded-xl border border-border bg-card p-6 shadow-panel"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="text-lg font-semibold text-card-foreground">
                          {h.roleTitle}
                        </h3>
                        <p className="mt-1 text-xs text-muted-foreground">{formatDate(h.date)}</p>
                      </div>
                      <span className="shrink-0 rounded-full bg-secondary px-3 py-1 text-sm font-semibold text-secondary-foreground">
                        {h.overallScore}/100
                      </span>
                    </div>
                    <div className="mt-4 h-1.5 w-full rounded-full bg-secondary">
                      <div
                        className="h-full rounded-full bg-navy"
                        style={{ width: `${Math.min(100, Math.max(0, h.overallScore))}%` }}
                      />
                    </div>
                    <div className="mt-5 flex items-center justify-between gap-4">
                      <Link
                        to="/report"
                        search={{ id: h.id }}
                        className="inline-flex items-center gap-2 text-sm font-semibold text-primary"
                      >
                        View report
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => void handleDelete(h.id)}
                        disabled={deleting === h.id}
                        className="text-xs font-semibold text-muted-foreground transition-colors hover:text-destructive disabled:opacity-50"
                      >
                        {deleting === h.id ? "Deleting…" : "Delete"}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}