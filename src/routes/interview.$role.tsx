import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Send, Timer } from "lucide-react";
import { getRole } from "@/lib/roles";
import {
  generateQuestions,
  gradeInterview,
  type InterviewQuestion,
} from "@/lib/interview.functions";
import { saveSession } from "@/lib/session-store";

export const Route = createFileRoute("/interview/$role")({
  head: () => ({
    meta: [
      { title: "Interview Room — InterviewPilot" },
      {
        name: "description",
        content: "Answer timed interview questions in a live chat with your AI interviewer.",
      },
      { property: "og:title", content: "Interview Room — InterviewPilot" },
      {
        property: "og:description",
        content: "Answer timed interview questions in a live chat with your AI interviewer.",
      },
    ],
  }),
  component: InterviewRoom,
});

type Turn = { role: "interviewer" | "candidate"; text: string };
type Answer = { question: string; answer: string; secondsUsed: number; secondsAllowed: number };

function formatTime(s: number) {
  const m = Math.floor(Math.max(0, s) / 60);
  const sec = Math.max(0, s) % 60;
  return `${m}:${String(sec).padStart(2, "0")}`;
}

function InterviewRoom() {
  const { role: roleId } = Route.useParams();
  const role = getRole(roleId);
  const navigate = useNavigate();
  const start = useServerFn(generateQuestions);
  const grade = useServerFn(gradeInterview);

  const [questions, setQuestions] = useState<InterviewQuestion[]>([]);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState("");
  const [remaining, setRemaining] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const answersRef = useRef<Answer[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  const current = questions[index];
  const allowed = current?.seconds ?? 0;
  const progress = useMemo(
    () => (questions.length ? (index / questions.length) * 100 : 0),
    [index, questions.length],
  );

  useEffect(() => {
    if (!role) return;
    let cancelled = false;
    setLoading(true);
    start({ data: { roleTitle: role.title, focus: role.focus } })
      .then((res) => {
        if (cancelled) return;
        setQuestions(res.questions);
        setTurns([
          {
            role: "interviewer",
            text: `Hi! I'll be your interviewer for the ${role.title} role today. We'll go through ${res.questions.length} questions — take your time, but keep an eye on the timer.`,
          },
          { role: "interviewer", text: res.questions[0].text },
        ]);
        setRemaining(res.questions[0].seconds);
        setLoading(false);
      })
      .catch((e: Error) => {
        if (cancelled) return;
        setError(e.message);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [role, start]);

  useEffect(() => {
    if (loading || submitting || !current) return;
    const t = setInterval(() => setRemaining((r) => (r > 0 ? r - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [loading, submitting, current, index]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [turns, submitting]);

  if (!role) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6">
        <div className="text-center">
          <h1 className="text-2xl font-semibold">Unknown role</h1>
          <Link to="/" className="mt-4 inline-block text-sm font-semibold text-primary underline">
            Back to roles
          </Link>
        </div>
      </main>
    );
  }

  async function submitAnswer() {
    if (!current || submitting) return;
    const text = input.trim();
    answersRef.current = [
      ...answersRef.current,
      {
        question: current.text,
        answer: text,
        secondsUsed: Math.max(0, allowed - remaining),
        secondsAllowed: allowed,
      },
    ];
    setTurns((t) => [...t, { role: "candidate", text: text || "(skipped)" }]);
    setInput("");

    const next = questions[index + 1];
    if (next) {
      setIndex(index + 1);
      setRemaining(next.seconds);
      setTurns((t) => [...t, { role: "interviewer", text: next.text }]);
      return;
    }

    setSubmitting(true);
    setTurns((t) => [
      ...t,
      { role: "interviewer", text: "That's the last one. Scoring your interview now…" },
    ]);
    try {
      const report = await grade({
        data: { roleTitle: role!.title, answers: answersRef.current },
      });
      saveSession({ roleTitle: role!.title, report });
      navigate({ to: "/report" });
    } catch (e) {
      setError((e as Error).message);
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col bg-background">
      <header className="bg-navy text-navy-foreground">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4 px-6 py-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm text-navy-foreground/75 transition-colors hover:text-navy-foreground"
          >
            <ArrowLeft className="h-4 w-4" /> Exit
          </Link>
          <span className="font-display text-sm font-semibold">{role.title} interview</span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-sm ${
              remaining === 0 && !loading
                ? "bg-destructive/20 text-destructive-foreground"
                : "bg-navy-soft text-gold"
            }`}
          >
            <Timer className="h-3.5 w-3.5" />
            {loading ? "--:--" : formatTime(remaining)}
          </span>
        </div>
        <div className="h-1 w-full bg-navy-soft">
          <div
            className="h-full bg-gold transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </header>

      <div ref={scrollRef} className="mx-auto w-full max-w-3xl flex-1 overflow-y-auto px-6 py-8">
        {loading && (
          <p className="animate-pulse text-sm text-muted-foreground">
            Your interviewer is preparing questions…
          </p>
        )}
        {error && (
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-foreground">
            {error}
          </div>
        )}
        <div className="space-y-5">
          {turns.map((turn, i) => (
            <div
              key={i}
              className={turn.role === "candidate" ? "flex justify-end" : "flex justify-start"}
            >
              <div
                className={
                  turn.role === "candidate"
                    ? "max-w-[80%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-primary px-4 py-3 text-sm leading-relaxed text-primary-foreground"
                    : "max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-bl-sm border border-border bg-card px-4 py-3 text-sm leading-relaxed text-card-foreground shadow-panel"
                }
              >
                {turn.role === "interviewer" && (
                  <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                    Interviewer
                  </span>
                )}
                {turn.text}
              </div>
            </div>
          ))}
          {submitting && (
            <p className="animate-pulse text-sm text-muted-foreground">Building your report…</p>
          )}
        </div>
      </div>

      <div className="border-t border-border bg-card">
        <div className="mx-auto w-full max-w-3xl px-6 py-4">
          <div className="flex items-end gap-3">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  void submitAnswer();
                }
              }}
              disabled={loading || submitting || !current}
              rows={3}
              placeholder="Type your answer…"
              className="flex-1 resize-none rounded-lg border border-input bg-background px-4 py-3 text-sm leading-relaxed text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:ring-2 focus:ring-ring/40 disabled:opacity-50"
            />
            <button
              onClick={() => void submitAnswer()}
              disabled={loading || submitting || !current}
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40"
            >
              {index === questions.length - 1 && questions.length > 0 ? "Finish" : "Send"}
              <Send className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {questions.length > 0
              ? `Question ${Math.min(index + 1, questions.length)} of ${questions.length} · ⌘/Ctrl + Enter to send`
              : "Preparing your interview"}
          </p>
        </div>
      </div>
    </main>
  );
}