const KEY = "interviewpilot.resume";

export type StoredResume = { fileName: string; text: string };

export function saveResume(resume: StoredResume) {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(KEY, JSON.stringify(resume));
}

export function loadResume(): StoredResume | null {
  if (typeof window === "undefined") return null;
  const raw = window.sessionStorage.getItem(KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StoredResume;
  } catch {
    return null;
  }
}

export function clearResume() {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(KEY);
}