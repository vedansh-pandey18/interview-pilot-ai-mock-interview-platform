import { describe, expect, test } from "bun:test";
import { nextMainQuestionIndex, type InterviewQuestionKind } from "./main-question-state";

describe("Realistic Mode main-question progression", () => {
  test("follow-ups never advance the authoritative main-question index", () => {
    let index = 0;
    const displayed: number[] = [];
    const mainQuestions: number[] = [];

    const receive = (kind: InterviewQuestionKind, explicit = true) => {
      index = nextMainQuestionIndex(index, kind, explicit);
      if (kind !== "final") displayed.push(index);
      if (kind === "main" && explicit) mainQuestions.push(index);
    };

    receive("main"); // Main Q1
    receive("followup");
    receive("followup");
    receive("main"); // Main Q2
    receive("followup");
    receive("main"); // Main Q3
    receive("main"); // Main Q4
    receive("followup");
    receive("main"); // Main Q5
    receive("final", false);

    expect(displayed).toEqual([1, 1, 1, 2, 2, 3, 4, 4, 5]);
    expect(mainQuestions).toEqual([1, 2, 3, 4, 5]);
    expect(index).toBe(5);
  });

  test("an untagged acknowledgment cannot start a new main question", () => {
    expect(nextMainQuestionIndex(2, "main", false)).toBe(2);
  });
});