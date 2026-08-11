import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Mic, MicOff, Send, Square, Timer } from "lucide-react";
import { getRole } from "@/lib/roles";
import { interviewTurn, gradeInterview, type ChatMessage } from "@/lib/interview.functions";
import { saveSession } from "@/lib/session-store";
import { saveInterview } from "@/lib/interviews.service";
import { loadResume } from "@/lib/resume-store";
import { loadMode, type InterviewMode } from "@/lib/mode-store";
import { nextMainQuestionIndex } from "@/lib/main-question-state";
import { useSpeechRecognition } from "@/hooks/use-speech-recognition";
import { useMediaStream } from "@/hooks/use-media-stream";
import { PermissionGate } from "@/components/interview/permission-gate";
import { InterviewerPanel, CandidatePanel } from "@/components/interview/realistic-stage";
import { QuestionPanel } from "@/components/interview/question-panel";
import { SpokenAnswerPanel, CodeAnswerPanel } from "@/components/interview/spoken-answer";

export const Route = createFileRoute("/_authenticated/interview/$role")({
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

const TOTAL_QUESTIONS = 5;
const DEFAULT_SECONDS = 180;

function formatTime(s: number) {
  const m = Math.floor(Math.max(0, s) / 60);
  const sec = Math.max(0, s) % 60;
  return `${m}:${String(sec).padStart(2, "0")}`;
}

function InterviewRoom() {
  const { role: roleId } = Route.useParams();
  const role = getRole(roleId);
  const navigate = useNavigate();
  const turn = useServerFn(interviewTurn);
  const grade = useServerFn(gradeInterview);

  // Full conversation history — every request resends all of this.
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [answered, setAnswered] = useState(0);
  // The sole Realistic-mode source of truth for the current MAIN question.
  // It advances only when a structured MAIN response starts the next question.
  const [mainQuestionIndex, setMainQuestionIndex] = useState(0);
  const [currentKind, setCurrentKind] = useState<"main" | "followup">("main");
  const [questionType, setQuestionType] = useState<"A" | "B">("A");
  const [done, setDone] = useState(false);
  const resumeRef = useRef<string | undefined>(undefined);
  const [mode, setMode] = useState<InterviewMode>("standard");
  const [modeLoaded, setModeLoaded] = useState(false);
  const [input, setInput] = useState("");
  const [remaining, setRemaining] = useState(DEFAULT_SECONDS);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [confirmShort, setConfirmShort] = useState(false);
  const [asking, setAsking] = useState(false);
  const startedRef = useRef(false);
  const startedAtRef = useRef<number>(Date.now());
  const scrollRef = useRef<HTMLDivElement>(null);
  const submitRef = useRef<(force?: boolean) => void>(() => {});
  const voiceBaseRef = useRef("");
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stopVoiceRef = useRef<() => void>(() => {});
  const {
    stream: mediaStream,
    granted: mediaGranted,
    requesting: mediaRequesting,
    errors: mediaErrors,
    request: requestMedia,
    stopAll: stopMedia,
  } = useMediaStream();

  const armSilenceTimer = () => {
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    silenceTimerRef.current = setTimeout(() => stopVoiceRef.current(), 6000);
  };

  const {
    supported: voiceSupported,
    listening,
    error: voiceError,
    start: startVoice,
    stop: stopVoice,
    clearError: clearVoiceError,
  } = useSpeechRecognition((text, isFinal) => {
    armSilenceTimer();
    const base = voiceBaseRef.current;
    const joined = base ? `${base.replace(/\s+$/, "")} ${text.trim()}` : text.trim();
    if (isFinal) voiceBaseRef.current = joined;
    setInput(joined);
  });

  stopVoiceRef.current = () => {
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    stopVoice();
  };

  function toggleVoice() {
    if (listening) {
      stopVoiceRef.current();
      return;
    }
    clearVoiceError();
    voiceBaseRef.current = input;
    startVoice();
    armSilenceTimer();
  }

  const finished = done;
  const progress = mode === "realistic"
    ? (Math.max(0, mainQuestionIndex - 1) / TOTAL_QUESTIONS) * 100
    : (Math.min(answered, TOTAL_QUESTIONS) / TOTAL_QUESTIONS) * 100;

  useEffect(() => {
    if (!role) return;
    resumeRef.current = loadResume()?.text;
    setMode(loadMode());
    setModeLoaded(true);
  }, [role]);

  useEffect(() => {
    if (!role || !modeLoaded || startedRef.current) return;
    if (mode === "realistic" && !mediaGranted) return;
    startedRef.current = true;
    const opening: ChatMessage[] = [{ role: "user", content: "Start the interview." }];
    turn({
      data: {
        roleId,
        messages: opening,
        resumeText: resumeRef.current,
        ...(mode === "realistic"
          ? { mainQuestionIndex: 0, currentQuestionKind: "main" as const }
          : {}),
      },
    })
      .then((res: {
        reply: string;
        seconds: number;
        kind: "main" | "followup" | "final";
        questionType: "A" | "B";
        hasExplicitQuestionKind: boolean;
      }) => {
        const openingIndex = mode === "realistic" ? 1 : 0;
        setMessages([
          ...opening,
          {
            role: "assistant",
            content: res.reply,
            ...(mode === "realistic"
              ? {
                  mainQuestionIndex: openingIndex,
                  questionKind: res.kind,
                }
              : {}),
          },
        ]);
        setCurrentKind(res.kind === "followup" ? "followup" : "main");
        if (mode === "realistic") setMainQuestionIndex(openingIndex);
        setQuestionType(res.questionType ?? "A");
        setRemaining(res.seconds ?? DEFAULT_SECONDS);
        setLoading(false);
      })
      .catch((e: Error) => {
        setError(e.message);
        setLoading(false);
      });
  }, [role, roleId, turn, modeLoaded, mode, mediaGranted]);

  // Release camera/mic as soon as the interview is over.
  useEffect(() => {
    if (finished) stopMedia();
  }, [finished, stopMedia]);

  useEffect(() => {
    if (loading || submitting || finished) return;
    const t = setInterval(() => setRemaining((r) => (r > 0 ? r - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [loading, submitting, finished, answered]);

  // Time expired -> auto-submit whatever is in the box (or an empty answer).
  useEffect(() => {
    if (remaining > 0 || loading || submitting || finished) return;
    submitRef.current(true);
  }, [remaining, loading, submitting, finished]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, submitting]);

  // Presentation only: briefly reflect "asking question" when a new AI turn lands.
  const lastMessage = messages[messages.length - 1];
  useEffect(() => {
    if (!lastMessage || lastMessage.role !== "assistant") return;
    setAsking(true);
    const t = setTimeout(() => setAsking(false), 1600);
    return () => clearTimeout(t);
  }, [lastMessage]);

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

  const realistic = mode === "realistic";

  if (realistic && !mediaGranted && !finished) {
    return (
      <PermissionGate
        roleTitle={role.title}
        requesting={mediaRequesting}
        errors={mediaErrors}
        onEnable={() => void requestMedia()}
      />
    );
  }

  const interviewerStatus = submitting
    ? "Processing response"
    : loading || asking
      ? "Asking question"
      : listening
        ? "Listening"
        : "Waiting for response";

  const currentQuestion =
    [...messages].reverse().find((m) => m.role === "assistant")?.content ?? "";
  const timeLabel = loading || finished ? "--:--" : formatTime(remaining);
  const submitLabel =
    currentKind === "main" &&
    (realistic ? mainQuestionIndex === TOTAL_QUESTIONS : answered === TOTAL_QUESTIONS - 1)
      ? "Finish"
      : "Submit Answer";
  const progressLabel = loading
    ? "Preparing your interview"
    : `Question ${Math.min(Math.max(mainQuestionIndex, 1), TOTAL_QUESTIONS)} of ${TOTAL_QUESTIONS}${
        currentKind === "followup" ? " · follow-up" : ""
      }`;

  async function submitAnswer(force = false) {
    if (loading || submitting || finished) return;
    const raw = input.trim();
    if (!force && raw.length < 20) {
      setConfirmShort(true);
      return;
    }
    setConfirmShort(false);
    stopVoiceRef.current();
    const text = raw || "(no answer given)";
    const unanswered = raw.length === 0;
    const nextAnswered = currentKind === "followup" ? answered : answered + 1;
    const history: ChatMessage[] = [
      ...messages,
      {
        role: "user",
        content: text,
        ...(unanswered ? { unanswered: true } : {}),
        ...(realistic
          ? { mainQuestionIndex, questionKind: currentKind }
          : {}),
      },
    ];

    setMessages(history);
    setInput("");
    voiceBaseRef.current = "";
    if (!realistic) setAnswered(nextAnswered);
    setSubmitting(true);
    setError(null);

    try {
      // Always send the entire conversation, never just the latest message.
      const res = await turn({
        data: {
          roleId,
          messages: history,
          resumeText: resumeRef.current,
          currentQuestionType: questionType,
          ...(realistic ? { mainQuestionIndex, currentQuestionKind: currentKind } : {}),
        },
      });
      const responseMainQuestionIndex = realistic
        ? nextMainQuestionIndex(
            mainQuestionIndex,
            res.kind,
            res.hasExplicitQuestionKind,
            TOTAL_QUESTIONS,
          )
        : mainQuestionIndex;
      const withReply: ChatMessage[] = [
        ...history,
        {
          role: "assistant",
          content: res.reply,
          ...(realistic
            ? {
                mainQuestionIndex: responseMainQuestionIndex,
                questionKind: res.kind,
              }
            : {}),
        },
      ];
      setMessages(withReply);

      if (res.kind === "final" || (!realistic && nextAnswered >= TOTAL_QUESTIONS && res.kind !== "followup")) {
        setDone(true);
        const report = await grade({
          data: {
            roleTitle: role!.title,
            evaluation: res.reply,
            transcript: withReply,
            resumeText: resumeRef.current,
          },
        });
        saveSession({ roleTitle: role!.title, report });
        try {
          await saveInterview({
            roleId: role!.id,
            roleTitle: role!.title,
            report,
            conversation: withReply,
            durationSeconds: Math.round((Date.now() - startedAtRef.current) / 1000),
          });
        } catch (saveError) {
          // The report is still shown from the session — saving is best-effort.
          console.error(saveError);
        }
        navigate({ to: "/report", search: { id: undefined } });
        return;
      }

      if (!realistic || res.hasExplicitQuestionKind) {
        setCurrentKind(res.kind === "followup" ? "followup" : "main");
      }
      if (realistic) setMainQuestionIndex(responseMainQuestionIndex);
      setQuestionType(res.questionType ?? "A");
      setRemaining(res.seconds ?? DEFAULT_SECONDS);
      setSubmitting(false);
    } catch (e) {
      setError((e as Error).message);
      setSubmitting(false);
    }
  }

  submitRef.current = (force?: boolean) => void submitAnswer(force);

  return (
    <main className="flex h-screen flex-col overflow-hidden bg-background">
      <header className="sticky top-0 z-30 bg-navy text-navy-foreground">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-2 px-4 py-3 sm:gap-4 sm:px-6 sm:py-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm text-navy-foreground/75 transition-colors hover:text-navy-foreground"
          >
            <ArrowLeft className="h-4 w-4" /> Exit
          </Link>
          <span className="truncate font-display text-xs font-semibold sm:text-sm">
            {role.title} interview
            {mode === "realistic" && (
              <span className="ml-2 rounded-full bg-navy-soft px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-gold">
                Realistic
              </span>
            )}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-sm ${
              remaining === 0 && !loading
                ? "bg-destructive/20 text-destructive-foreground"
                : "bg-navy-soft text-gold"
            }`}
          >
            <Timer className="h-3.5 w-3.5" />
            {loading || finished ? "--:--" : formatTime(remaining)}
          </span>
        </div>
        <div className="h-1 w-full bg-navy-soft">
          <div
            className="h-full bg-gold transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </header>

      {realistic ? (
        <div className="mx-auto flex w-full max-w-6xl min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 py-3 sm:gap-4 sm:px-6 lg:overflow-hidden lg:py-4">
          <div className="grid shrink-0 grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
            <div className="h-[clamp(120px,22vh,220px)] sm:h-[clamp(130px,24vh,240px)] lg:h-[clamp(140px,28vh,260px)]">
              <InterviewerPanel status={interviewerStatus} />
            </div>
            <div className="h-[clamp(120px,22vh,220px)] sm:h-[clamp(130px,24vh,240px)] lg:h-[clamp(140px,28vh,260px)]">
              <CandidatePanel stream={mediaStream} />
            </div>
          </div>

          <div className="grid min-h-0 flex-1 gap-3 sm:gap-4 lg:grid-cols-2">
            <QuestionPanel
              questionNumber={Math.min(Math.max(mainQuestionIndex, 1), TOTAL_QUESTIONS)}
              total={TOTAL_QUESTIONS}
              questionType={questionType}
              isFollowUp={currentKind === "followup"}
              question={currentQuestion}
              timeLabel={timeLabel}
              loading={loading}
            />

            <section className="flex min-h-[220px] flex-col gap-3 overflow-y-auto rounded-xl border border-border bg-card p-4 shadow-panel sm:p-5 lg:min-h-0">
              {error && (
                <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-foreground">
                  {error}
                </div>
              )}
              {submitting && (
                <p className="text-xs text-muted-foreground">
                  {finished ? "Building your report…" : "The interviewer is reviewing your answer…"}
                </p>
              )}
              {confirmShort && (
                <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-secondary px-4 py-3 text-sm text-foreground">
                  <span className="flex-1">
                    Your answer is very short. Do you want to submit it anyway?
                  </span>
                  <button
                    onClick={() => void submitAnswer(true)}
                    className="rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground"
                  >
                    Submit anyway
                  </button>
                  <button
                    onClick={() => setConfirmShort(false)}
                    className="rounded-md border border-border px-3 py-1.5 text-xs font-semibold text-foreground"
                  >
                    Keep editing
                  </button>
                </div>
              )}
              {(voiceError || (!voiceSupported && !loading)) && (
                <p className="text-xs text-muted-foreground">
                  {voiceError ?? "Voice input is not supported in this browser."}
                </p>
              )}
              {questionType === "B" ? (
                <CodeAnswerPanel
                  value={input}
                  fill
                  onChange={(v) => {
                    setInput(v);
                    voiceBaseRef.current = v;
                    if (confirmShort) setConfirmShort(false);
                  }}
                  disabled={loading || submitting || finished}
                  listening={listening}
                  supported={voiceSupported}
                  onToggleMic={toggleVoice}
                  onSubmit={() => void submitAnswer()}
                  submitLabel={submitLabel}
                />
              ) : (
                <SpokenAnswerPanel
                  transcript={input}
                  fill
                  listening={listening}
                  supported={voiceSupported}
                  disabled={loading || submitting || finished}
                  onToggleMic={toggleVoice}
                  onSubmit={() => void submitAnswer()}
                  submitLabel={submitLabel}
                />
              )}
            </section>
          </div>

          <p className="shrink-0 text-center text-xs text-muted-foreground">{progressLabel}</p>
        </div>
      ) : (
      <>
      <div
        ref={scrollRef}
        className="mx-auto w-full max-w-3xl min-h-0 flex-1 overflow-y-auto px-6 py-8"
      >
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
          {messages.slice(1).map((m, i) => {
            const isQuestion = m.role === "assistant" && m.content.includes("?");
            return (
            <div
              key={i}
              className={m.role === "user" ? "flex justify-end" : "flex justify-start"}
            >
              <div
                className={
                  m.role === "user"
                    ? "max-w-[80%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-primary px-4 py-3 text-sm leading-relaxed text-primary-foreground"
                    : isQuestion
                      ? "max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-bl-sm border border-border border-l-4 border-l-gold bg-card px-4 py-3 text-sm font-medium leading-relaxed text-card-foreground shadow-panel"
                      : "max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-bl-sm border border-border bg-secondary px-4 py-3 text-sm italic leading-relaxed text-muted-foreground"
                }
              >
                {m.role === "assistant" && (
                  <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                    {isQuestion ? "Interviewer" : "Interviewer · note"}
                  </span>
                )}
                {m.content}
              </div>
            </div>
            );
          })}
          {submitting && (
            <div className="flex justify-start">
              <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm border border-border bg-card px-4 py-3 shadow-panel">
                <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.3s]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.15s]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground" />
                <span className="ml-1 text-xs text-muted-foreground">
                  {finished ? "Building your report…" : "The interviewer is typing…"}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-border bg-card">
        <div className="mx-auto w-full max-w-3xl px-6 py-4">
          {confirmShort && (
            <div className="mb-3 flex flex-wrap items-center gap-3 rounded-lg border border-border bg-secondary px-4 py-3 text-sm text-foreground">
              <span className="flex-1">
                Your answer is very short. Do you want to submit it anyway?
              </span>
              <button
                onClick={() => void submitAnswer(true)}
                className="rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground"
              >
                Submit anyway
              </button>
              <button
                onClick={() => setConfirmShort(false)}
                className="rounded-md border border-border px-3 py-1.5 text-xs font-semibold text-foreground"
              >
                Keep editing
              </button>
            </div>
          )}
          {(voiceError || (!voiceSupported && !loading)) && (
            <p className="mb-2 text-xs text-muted-foreground">
              {voiceError ?? "Voice input is not supported in this browser."}
            </p>
          )}
          {realistic ? (
            questionType === "B" ? (
              <CodeAnswerPanel
                value={input}
                onChange={(v) => {
                  setInput(v);
                  voiceBaseRef.current = v;
                  if (confirmShort) setConfirmShort(false);
                }}
                disabled={loading || submitting || finished}
                listening={listening}
                supported={voiceSupported}
                onToggleMic={toggleVoice}
                onSubmit={() => void submitAnswer()}
                submitLabel={
                  currentKind === "main" && answered === TOTAL_QUESTIONS - 1
                    ? "Finish"
                    : "Submit Answer"
                }
              />
            ) : (
              <SpokenAnswerPanel
                transcript={input}
                listening={listening}
                supported={voiceSupported}
                disabled={loading || submitting || finished}
                onToggleMic={toggleVoice}
                onSubmit={() => void submitAnswer()}
                submitLabel={
                  currentKind === "main" && answered === TOTAL_QUESTIONS - 1
                    ? "Finish"
                    : "Submit Answer"
                }
              />
            )
          ) : (
          <div className="flex items-end gap-3">
            <textarea
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                voiceBaseRef.current = e.target.value;
                if (confirmShort) setConfirmShort(false);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void submitAnswer();
                }
              }}
              disabled={loading || submitting || finished}
              rows={3}
              placeholder="Type your answer…"
              className="flex-1 resize-none rounded-lg border border-input bg-background px-4 py-3 text-sm leading-relaxed text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:ring-2 focus:ring-ring/40 disabled:opacity-50"
            />
            <button
              type="button"
              onClick={toggleVoice}
              disabled={!voiceSupported || loading || submitting || finished}
              aria-label={listening ? "Stop recording" : "Start voice input"}
              title={
                voiceSupported
                  ? listening
                    ? "Stop recording"
                    : "Answer with your voice"
                  : "Voice input is not supported in this browser."
              }
              className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border transition-colors disabled:opacity-40 ${
                listening
                  ? "border-destructive/40 bg-destructive/10 text-destructive"
                  : "border-input bg-background text-foreground hover:bg-secondary"
              }`}
            >
              {!voiceSupported ? (
                <MicOff className="h-4 w-4" />
              ) : listening ? (
                <Square className="h-4 w-4 fill-current" />
              ) : (
                <Mic className="h-4 w-4" />
              )}
            </button>
            <button
              onClick={() => void submitAnswer()}
              disabled={loading || submitting || finished}
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40"
            >
              {currentKind === "main" && answered === TOTAL_QUESTIONS - 1 ? "Finish" : "Submit Answer"}
              <Send className="h-4 w-4" />
            </button>
          </div>
          )}
          <p className="mt-2 text-xs text-muted-foreground">
            {listening ? (
              <span className="inline-flex items-center gap-2 text-destructive">
                <span className="h-2 w-2 animate-pulse rounded-full bg-destructive" />
                Listening… speak your answer, then press Submit.
              </span>
            ) : loading
              ? "Preparing your interview"
              : `Question ${Math.min(answered + 1, TOTAL_QUESTIONS)} of ${TOTAL_QUESTIONS}${
                  currentKind === "followup" ? " · follow-up" : ""
                } · Enter to submit · Shift + Enter for a new line`}
          </p>
        </div>
      </div>
      </>
      )}
    </main>
  );
}