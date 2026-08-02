import { useEffect, useRef } from "react";
import { Bot, Video } from "lucide-react";

export type InterviewerStatus = "Asking question" | "Listening" | "Waiting for response";

export function RealisticStage({
  stream,
  status,
}: {
  stream: MediaStream | null;
  status: InterviewerStatus;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && stream) videoRef.current.srcObject = stream;
  }, [stream]);

  return (
    <div className="grid grid-cols-2 gap-3 border-b border-border bg-secondary/40 px-4 py-3 sm:gap-4 sm:px-6">
      <div className="relative overflow-hidden rounded-xl border border-border bg-navy text-navy-foreground">
        <div className="flex h-28 flex-col items-center justify-center gap-2 sm:h-36">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-navy-soft text-gold sm:h-12 sm:w-12">
            <Bot className="h-5 w-5" />
          </span>
          <span className="font-display text-xs font-semibold sm:text-sm">AI Interviewer</span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-navy-soft px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-gold">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-gold" />
            {status}
          </span>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-xl border border-border bg-navy">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="h-28 w-full scale-x-[-1] object-cover sm:h-36"
        />
        <span className="absolute bottom-2 left-2 inline-flex items-center gap-1.5 rounded-full bg-navy/80 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-navy-foreground">
          <Video className="h-3 w-3" /> You
        </span>
      </div>
    </div>
  );
}
