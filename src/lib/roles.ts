export type RoleId = "sde-intern" | "data-analyst" | "frontend-developer";

export type Role = {
  id: RoleId;
  title: string;
  blurb: string;
  focus: string[];
};

export const ROLES: Role[] = [
  {
    id: "sde-intern",
    title: "SDE Intern",
    blurb: "Data structures, problem solving and internship-level fundamentals.",
    focus: ["DSA", "Complexity", "Projects"],
  },
  {
    id: "data-analyst",
    title: "Data Analyst",
    blurb: "SQL, statistics, dashboards and turning numbers into decisions.",
    focus: ["SQL", "Statistics", "Storytelling"],
  },
  {
    id: "frontend-developer",
    title: "Frontend Developer",
    blurb: "JavaScript, React, browser rendering and interface craft.",
    focus: ["React", "CSS", "Performance"],
  },
];

export function getRole(id: string): Role | undefined {
  return ROLES.find((r) => r.id === id);
}