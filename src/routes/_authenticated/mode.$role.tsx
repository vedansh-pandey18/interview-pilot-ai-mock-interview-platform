import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Keyboard, Video } from "lucide-react";
import { getRole } from "@/lib/roles";
import { saveMode, type InterviewMode } from "@/lib/mode-store";

export const Route = createFileRoute("/_authenticated/mode/$role")({
  head: () => ({
    meta: [
      { title: "Choose Interview Mode — InterviewPilot" },
      {
        name: "description",
        content:
          "Pick a Standard typed interview or a Realistic face-to-face style interview before you begin your mock session.",
      },
      { property: "og:title", content: "Choose Interview Mode — InterviewPilot" },
      {
        property: "og:description",
        content: "Standard or Realistic — choose how you want to practise your interview.",
      },
    ],
  }),
  component: ModeScreen,
});

const OPTIONS: {
  id: InterviewMode;
  title: string;
  blurb: string;
  points: string[];
  icon: typeof Keyboard;
}[] = [
  {
    id: "standard",
    title: "Standard Interview",
    blurb: "The classic InterviewPilot experience — type or speak your answers at your own pace.",
    points: ["Keyboard input", "Optional voice input", "Same timers and scoring"],
    icon: Keyboard,
  },
  {
    id: "realistic",
    title: "Realistic Interview",
    blurb: "A face-to-face style round where you speak your answers as you would on a real call.",
    points: [
      "Camera and microphone required",
      "Answers are primarily spoken",
      "Keyboard only for coding questions",
    ],
    icon: Video,
  },
];

function ModeScreen() {
  const { role: roleId } = Route.useParams();
  const role = getRole(roleId);
  const navigate = useNavigate();
  const [selected, setSelected] = useState<InterviewMode>("standard");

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

  return (
    <main className="min-h-screen bg-background">
      <header className="bg-navy text-navy-foreground">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-5">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm text-navy-foreground/75 transition-colors hover:text-navy-foreground"
          >
            <ArrowLeft className="h-4 w-4" /> Roles
          </Link>
          <span className="font-display text-sm font-semibold">{role.title} interview</span>
        </div>
      </header>

      <section className="mx-auto max-w-3xl px-6 py-14">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-muted-foreground">
          Step 1 of 2
        </p>
        <h1 className="mt-3 text-3xl font-semibold leading-tight text-foreground">
          Choose your interview mode
        </h1>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground">
          Both modes use the same questions, timers and scoring. Only the way you answer changes.
        </p>

        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {OPTIONS.map((o) => {
            const active = selected === o.id;
            return (
              <button
                key={o.id}
                type="button"
                onClick={() => setSelected(o.id)}
                aria-pressed={active}
                className={`flex flex-col rounded-xl border bg-card p-6 text-left shadow-panel transition-all hover:-translate-y-1 hover:shadow-lift ${
                  active ? "border-primary ring-2 ring-ring/30" : "border-border"
                }`}
              >
                <o.icon className="h-5 w-5 text-primary" />
                <h2 className="mt-4 text-lg font-semibold text-foreground">{o.title}</h2>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                  {o.blurb}
                </p>
                <ul className="mt-4 space-y-1.5">
                  {o.points.map((p) => (
                    <li key={p} className="text-xs text-muted-foreground">
                      · {p}
                    </li>
                  ))}
                </ul>
              </button>
            );
          })}
        </div>

        <div className="mt-8">
          <button
            onClick={() => {
              saveMode(selected);
              navigate({ to: "/start/$role", params: { role: roleId } });
            }}
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            Continue
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>
    </main>
  );
}
