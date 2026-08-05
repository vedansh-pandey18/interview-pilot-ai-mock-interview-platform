import { Code2, Mic, Send, Square } from "lucide-react";

export function SpokenAnswerPanel({
  transcript,
  listening,
  supported,
  disabled,
  onToggleMic,
  onSubmit,
  submitLabel,
  fill,
}: {
  transcript: string;
  listening: boolean;
  supported: boolean;
  disabled: boolean;
  onToggleMic: () => void;
  onSubmit: () => void;
  submitLabel: string;
  fill?: boolean;
}) {
  return (
    <div className={fill ? "flex min-h-0 flex-1 flex-col gap-3" : "space-y-3"}>
      <div className="flex shrink-0 items-center gap-3 rounded-lg border border-border bg-secondary/60 px-4 py-3">
        <button
          type="button"
          onClick={onToggleMic}
          disabled={!supported || disabled}
          aria-label={listening ? "Stop recording" : "Start voice input"}
          className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-colors disabled:opacity-40 ${
            listening
              ? "border-destructive/40 bg-destructive/10 text-destructive"
              : "border-input bg-background text-foreground hover:bg-secondary"
          }`}
        >
          {listening ? <Square className="h-4 w-4 fill-current" /> : <Mic className="h-4 w-4" />}
        </button>
        <div className="min-w-0 flex-1">
          <p className="font-display text-sm font-semibold text-foreground">Answer verbally</p>
          <p className="text-xs text-muted-foreground">
            {listening
              ? "Listening… speak your answer, then review it and press Submit."
              : supported
                ? "Tap the microphone and speak. Nothing is submitted until you press Submit."
                : "Voice input is not supported in this browser."}
          </p>
        </div>
        {listening && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-destructive/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-destructive">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-destructive" /> Listening
          </span>
        )}
      </div>

      <div
        className={`min-h-20 rounded-lg border border-border bg-background px-4 py-3 text-sm leading-relaxed text-foreground ${
          fill ? "min-h-[96px] flex-1 overflow-y-auto" : ""
        }`}
      >
        <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          Live transcript
        </span>
        {transcript ? (
          <span className="whitespace-pre-wrap">{transcript}</span>
        ) : (
          <span className="text-muted-foreground">Your spoken answer will appear here…</span>
        )}
      </div>

      <button
        onClick={onSubmit}
        disabled={disabled}
        className="inline-flex h-11 w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40"
      >
        {submitLabel}
        <Send className="h-4 w-4" />
      </button>
    </div>
  );
}

export function CodeAnswerPanel({
  value,
  onChange,
  disabled,
  listening,
  supported,
  onToggleMic,
  onSubmit,
  submitLabel,
  fill,
}: {
  value: string;
  onChange: (v: string) => void;
  disabled: boolean;
  listening: boolean;
  supported: boolean;
  onToggleMic: () => void;
  onSubmit: () => void;
  submitLabel: string;
  fill?: boolean;
}) {
  return (
    <div className={fill ? "flex min-h-0 flex-1 flex-col gap-3" : "space-y-3"}>
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          <Code2 className="h-4 w-4" /> Coding question · keyboard enabled
        </span>
        <button
          type="button"
          onClick={onToggleMic}
          disabled={!supported || disabled}
          aria-label={listening ? "Stop recording" : "Start voice input"}
          className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors disabled:opacity-40 ${
            listening
              ? "border-destructive/40 bg-destructive/10 text-destructive"
              : "border-input bg-background text-foreground hover:bg-secondary"
          }`}
        >
          {listening ? <Square className="h-4 w-4 fill-current" /> : <Mic className="h-4 w-4" />}
        </button>
      </div>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        rows={fill ? 6 : 8}
        spellCheck={false}
        placeholder="Write your code here…"
        className={`w-full rounded-lg border border-input bg-navy px-4 py-3 font-mono text-sm leading-relaxed text-navy-foreground outline-none transition-shadow placeholder:text-navy-foreground/50 focus:ring-2 focus:ring-ring/40 disabled:opacity-50 ${
          fill ? "min-h-[160px] flex-1 resize-none overflow-y-auto" : "resize-y"
        }`}
      />
      <button
        onClick={onSubmit}
        disabled={disabled}
        className="inline-flex h-11 w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40"
      >
        {submitLabel}
        <Send className="h-4 w-4" />
      </button>
    </div>
  );
}