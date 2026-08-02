import { Camera, Mic, ShieldCheck } from "lucide-react";
import { Link } from "@tanstack/react-router";
import type { MediaGateError } from "@/hooks/use-media-stream";

export function PermissionGate({
  roleTitle,
  requesting,
  errors,
  onEnable,
}: {
  roleTitle: string;
  requesting: boolean;
  errors: MediaGateError;
  onEnable: () => void;
}) {
  const hasError = !!(errors.camera || errors.microphone || errors.generic);
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 py-12">
      <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-8 shadow-panel">
        <span className="inline-flex items-center gap-2 rounded-full bg-secondary px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          Realistic Interview
        </span>
        <h1 className="mt-4 font-display text-2xl font-semibold text-foreground">
          Enable your camera and microphone
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Realistic Interview requires your camera and microphone to be enabled throughout the
          interview for your {roleTitle} session.
        </p>

        <div className="mt-6 space-y-3">
          <div className="flex items-center gap-3 rounded-lg border border-border bg-secondary px-4 py-3 text-sm text-foreground">
            <Camera className="h-4 w-4 text-primary" /> Live webcam preview beside the interviewer
          </div>
          <div className="flex items-center gap-3 rounded-lg border border-border bg-secondary px-4 py-3 text-sm text-foreground">
            <Mic className="h-4 w-4 text-primary" /> Microphone for spoken answers
          </div>
          <div className="flex items-center gap-3 rounded-lg border border-border bg-secondary px-4 py-3 text-sm text-foreground">
            <ShieldCheck className="h-4 w-4 text-primary" /> Nothing is recorded, stored, or uploaded
          </div>
        </div>

        {hasError && (
          <div className="mt-5 space-y-1 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-foreground">
            {errors.camera && <p>{errors.camera}</p>}
            {errors.microphone && <p>{errors.microphone}</p>}
            {errors.generic && <p>{errors.generic}</p>}
            <p className="text-xs text-muted-foreground">
              Allow access in your browser settings, then try again.
            </p>
          </div>
        )}

        <button
          onClick={onEnable}
          disabled={requesting}
          className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {requesting ? "Requesting access…" : hasError ? "Retry permissions" : "Enable Camera & Microphone"}
        </button>
        <Link
          to="/"
          className="mt-4 block text-center text-xs font-semibold text-muted-foreground underline"
        >
          Exit interview
        </Link>
      </div>
    </main>
  );
}
