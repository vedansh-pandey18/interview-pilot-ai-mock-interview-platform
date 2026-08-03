import { useEffect, useRef } from "react";
import { Bot, Loader2, Mic, MessageSquareQuote, Video } from "lucide-react";

export type InterviewerStatus =
  | "Asking question"
  | "Listening"
  | "Waiting for response"
  | "Processing response";

const STATUS_LABEL: Record<InterviewerStatus, string> = {
  "Asking question": "Asking question",
  Listening: "Listening…",
  "Waiting for response": "Waiting for response",
  "Processing response": "Processing response…",
};

function StatusIcon({ status }: { status: InterviewerStatus }) {
  if (status === "Listening") return <Mic className="h-3.5 w-3.5" />;
  if (status === "Processing response") return <Loader2 className="h-3.5 w-3.5 animate-spin" />;
  if (status === "Asking question") return <MessageSquareQuote className="h-3.5 w-3.5" />;
  return <span className="h-1.5 w-1.5 rounded-full bg-current" />;
}

export function InterviewerPanel({ status }: { status: InterviewerStatus }) {
  const active = status === "Listening" || status === "Asking question";
  return (
    <div className="relative flex h-full min-h-0 flex-col items-center justify-center gap-3 overflow-hidden rounded-xl border border-border bg-navy p-4 text-navy-foreground">
      <span
        className={`relative inline-flex h-14 w-14 items-center justify-center rounded-full bg-navy-soft text-gold transition-all duration-500 sm:h-16 sm:w-16 ${
          active ? "ring-2 ring-gold/40" : "ring-1 ring-navy-foreground/10"
        }`}
      >
        {active && (
          <span className="absolute inset-0 animate-ping rounded-full bg-gold/10" />
        )}
        <Bot className="h-6 w-6 sm:h-7 sm:w-7" />
      </span>
      <span className="font-display text-sm font-semibold">AI Interviewer</span>
      <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-navy-foreground/50">
        Status
      </span>
      <span className="inline-flex items-center gap-2 rounded-full bg-navy-soft px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-gold transition-all duration-300">
        <StatusIcon status={status} />
        {STATUS_LABEL[status]}
      </span>
    </div>
  );
}

export function CandidatePanel({ stream }: { stream: MediaStream | null }) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && stream) videoRef.current.srcObject = stream;
  }, [stream]);

  return (
    <div className="relative h-full min-h-0 overflow-hidden rounded-xl border border-border bg-navy">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className="h-full w-full scale-x-[-1] object-contain"
      />
      <span className="absolute bottom-2 left-2 inline-flex items-center gap-1.5 rounded-full bg-navy/80 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-navy-foreground">
        <Video className="h-3 w-3" /> You
      </span>
    </div>
  );
}

export function RealisticStage({
  stream,
  status,
}: {
  stream: MediaStream | null;
  status: InterviewerStatus;
}) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4">
      <div className="aspect-video min-h-0">
        <InterviewerPanel status={status} />
      </div>
      <div className="aspect-video min-h-0">
        <CandidatePanel stream={stream} />
      </div>
    </div>
  );
}
