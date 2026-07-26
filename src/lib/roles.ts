export type RoleId = "sde-intern" | "data-analyst" | "frontend-developer";

export type Role = {
  id: RoleId;
  title: string;
  blurb: string;
  focus: string[];
  /** The {{ROLE}} block injected into the interviewer system prompt. */
  promptRole: string;
};

export const ROLES: Role[] = [
  {
    id: "sde-intern",
    title: "SDE Intern",
    blurb: "Data structures, problem solving and internship-level fundamentals.",
    focus: ["DSA", "Complexity", "Projects"],
    promptRole: `"Software Development Engineer (Intern)"
Focus areas: data structures & algorithms fundamentals, basic problem-solving
and complexity analysis, one language/project deep-dive from their resume,
CS fundamentals (OOP, DBMS, OS basics), and a behavioral question about
teamwork/learning ability. Keep difficulty at entry-level/college-hire scope
— no assumption of prior industry experience.`,
  },
  {
    id: "data-analyst",
    title: "Data Analyst",
    blurb: "SQL, statistics, dashboards and turning numbers into decisions.",
    focus: ["SQL", "Statistics", "Storytelling"],
    promptRole: `"Data Analyst"
Focus areas: SQL query reasoning, a case-style question involving metrics/
dashboards or A/B test interpretation, Excel/BI tool familiarity, a
statistics fundamentals question (e.g. mean vs median, sampling bias,
correlation vs causation), and a behavioral question about presenting
data insights to non-technical stakeholders.`,
  },
  {
    id: "frontend-developer",
    title: "Frontend Developer",
    blurb: "JavaScript, React, browser rendering and interface craft.",
    focus: ["React", "CSS", "Performance"],
    promptRole: `"Frontend Developer"
Focus areas: JavaScript/TypeScript fundamentals, a React (or framework of
choice) concept question, a CSS/responsive-design or performance
optimization question, a system-design-lite question (e.g. building a
reusable component or handling state at scale), and a behavioral question
about collaborating with designers/backend engineers.`,
  },
];

export function getRole(id: string): Role | undefined {
  return ROLES.find((r) => r.id === id);
}