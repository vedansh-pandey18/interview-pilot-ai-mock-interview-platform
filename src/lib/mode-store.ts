export type InterviewMode = "standard" | "realistic";

const KEY = "interviewpilot.mode";

export function saveMode(mode: InterviewMode) {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(KEY, mode);
}

export function loadMode(): InterviewMode {
  if (typeof window === "undefined") return "standard";
  return window.sessionStorage.getItem(KEY) === "realistic" ? "realistic" : "standard";
}

export function clearMode() {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(KEY);
}
