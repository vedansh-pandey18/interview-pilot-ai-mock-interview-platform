import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, FileText, Loader2, Upload, X } from "lucide-react";
import { getRole } from "@/lib/roles";
import { extractResumeText } from "@/lib/resume-extract";
import { clearResume, saveResume } from "@/lib/resume-store";

export const Route = createFileRoute("/_authenticated/start/$role")({
  head: () => ({
    meta: [
      { title: "Upload Your Resume — InterviewPilot" },
      {
        name: "description",
        content:
          "Optionally upload a PDF or DOCX resume so your mock interview questions reference your real projects and skills.",
      },
      { property: "og:title", content: "Upload Your Resume — InterviewPilot" },
      {
        property: "og:description",
        content: "Optionally add your resume for a personalised mock interview.",
      },
    ],
  }),
  component: StartScreen,
});

function StartScreen() {
  const { role: roleId } = Route.useParams();
  const role = getRole(roleId);
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);

  const [fileName, setFileName] = useState<string | null>(null);
  const [chars, setChars] = useState(0);
  const [parsing, setParsing] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setParsing(true);
    try {
      const text = await extractResumeText(file);
      if (text.length < 40) throw new Error("We couldn't read any text from that file.");
      saveResume({ fileName: file.name, text });
      setFileName(file.name);
      setChars(text.length);
    } catch (e) {
      clearResume();
      setFileName(null);
      setChars(0);
      setError((e as Error).message);
    } finally {
      setParsing(false);
    }
  }

  function remove() {
    clearResume();
    setFileName(null);
    setChars(0);
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <main className="min-h-screen bg-background">
      <header className="bg-navy text-navy-foreground">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-5">
          <Link
            to="/mode/$role"
            params={{ role: roleId }}
            className="inline-flex items-center gap-2 text-sm text-navy-foreground/75 transition-colors hover:text-navy-foreground"
          >
            <ArrowLeft className="h-4 w-4" /> Mode
          </Link>
          <span className="font-display text-sm font-semibold">{role.title} interview</span>
        </div>
      </header>

      <section className="mx-auto max-w-3xl px-6 py-14">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-muted-foreground">
          Step 2 of 2 · Optional
        </p>
        <h1 className="mt-3 text-3xl font-semibold leading-tight text-foreground">
          Add your resume for a personalised interview
        </h1>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground">
          Upload a PDF or DOCX and your interviewer will ask about the actual projects,
          technologies and achievements on it. It stays on this device for this session only —
          you can skip this entirely.
        </p>

        <div className="mt-8 rounded-xl border border-border bg-card p-6 shadow-panel">
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.docx"
            className="hidden"
            onChange={(e) => void handleFile(e.target.files?.[0])}
          />

          {fileName ? (
            <div className="flex items-center gap-3">
              <FileText className="h-5 w-5 text-primary" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-foreground">{fileName}</p>
                <p className="text-xs text-muted-foreground">
                  {chars.toLocaleString()} characters extracted
                </p>
              </div>
              <button
                onClick={remove}
                className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-semibold text-foreground"
              >
                <X className="h-3.5 w-3.5" /> Remove
              </button>
            </div>
          ) : (
            <button
              onClick={() => inputRef.current?.click()}
              disabled={parsing}
              className="flex w-full flex-col items-center gap-2 rounded-lg border border-dashed border-border px-6 py-10 text-center transition-colors hover:border-navy/30 disabled:opacity-60"
            >
              {parsing ? (
                <Loader2 className="h-5 w-5 animate-spin text-primary" />
              ) : (
                <Upload className="h-5 w-5 text-primary" />
              )}
              <span className="text-sm font-semibold text-foreground">
                {parsing ? "Reading your resume…" : "Choose a PDF or DOCX file"}
              </span>
              <span className="text-xs text-muted-foreground">Optional · stays in this session</span>
            </button>
          )}

          {error && (
            <p className="mt-4 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-foreground">
              {error}
            </p>
          )}
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <button
            onClick={() => navigate({ to: "/interview/$role", params: { role: roleId } })}
            disabled={parsing}
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            {fileName ? "Start personalised interview" : "Start interview"}
            <ArrowRight className="h-4 w-4" />
          </button>
          {!fileName && (
            <button
              onClick={() => {
                clearResume();
                navigate({ to: "/interview/$role", params: { role: roleId } });
              }}
              className="text-sm font-semibold text-muted-foreground underline"
            >
              Skip resume
            </button>
          )}
        </div>
      </section>
    </main>
  );
}