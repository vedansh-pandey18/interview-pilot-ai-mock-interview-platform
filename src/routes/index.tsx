import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, Clock3, ClipboardCheck, MessagesSquare } from "lucide-react";
import { ROLES } from "@/lib/roles";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "InterviewPilot — Practice Mock Interviews" },
      {
        name: "description",
        content:
          "Pick a role, answer five timed interview questions, and get a scored report card with strengths, weaknesses and a model answer.",
      },
      { property: "og:title", content: "InterviewPilot — Practice Mock Interviews" },
      {
        property: "og:description",
        content:
          "Pick a role, answer five timed interview questions, and get a scored report card with strengths, weaknesses and a model answer.",
      },
    ],
  }),
  component: Index,
});

const STEPS = [
  { icon: MessagesSquare, label: "Live question round" },
  { icon: Clock3, label: "Timed per question" },
  { icon: ClipboardCheck, label: "Instant report card" },
];

function Index() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setSignedIn(!!session);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <main className="min-h-screen bg-background">
      <header className="bg-navy text-navy-foreground">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
          <span className="font-display text-lg font-semibold tracking-tight">
            Interview<span className="text-gold">Pilot</span>
          </span>
          <nav className="flex items-center gap-5">
            {signedIn === false ? (
              <Link
                to="/auth"
                className="text-sm font-semibold text-navy-foreground/80 transition-colors hover:text-gold"
              >
                Sign in
              </Link>
            ) : signedIn ? (
              <>
                <Link
                  to="/dashboard"
                  className="text-sm font-semibold text-navy-foreground/80 transition-colors hover:text-gold"
                >
                  Dashboard
                </Link>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="text-sm font-semibold text-navy-foreground/60 transition-colors hover:text-gold"
                >
                  Sign out
                </button>
              </>
            ) : null}
          </nav>
        </div>
      </header>

      <section className="bg-navy text-navy-foreground">
        <div className="mx-auto max-w-5xl px-6 pb-20 pt-10">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold">
            Mock interview studio
          </p>
          <h1 className="mt-4 max-w-2xl text-4xl font-semibold leading-tight sm:text-5xl">
            Rehearse the interview before it decides your offer.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-navy-foreground/75">
            Five role-specific questions, a timer on each answer, and an honest score the moment
            you finish.
          </p>
          <ul className="mt-8 flex flex-wrap gap-x-8 gap-y-3">
            {STEPS.map((s) => (
              <li
                key={s.label}
                className="flex items-center gap-2 text-sm text-navy-foreground/80"
              >
                <s.icon className="h-4 w-4 text-gold" strokeWidth={2} />
                {s.label}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-6 py-16">
        <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          Choose your role
        </h2>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {ROLES.map((role) => (
            <Link
              key={role.id}
              to="/start/$role"
              params={{ role: role.id }}
              className="group flex flex-col rounded-xl border border-border bg-card p-6 shadow-panel transition-all hover:-translate-y-1 hover:border-navy/30 hover:shadow-lift"
            >
              <h3 className="text-xl font-semibold text-foreground">{role.title}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                {role.blurb}
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {role.focus.map((f) => (
                  <span
                    key={f}
                    className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground"
                  >
                    {f}
                  </span>
                ))}
              </div>
              <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary">
                Start interview
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
