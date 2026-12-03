import { describe, expect, it } from "vitest";
import {
  announcementFor,
  answeredCount,
  clockOffsetMs,
  formatCountdown,
  formatPercent,
  initialAnswers,
  minutesOf,
  remainingMs,
  testAction,
  timerTone,
} from "../../src/features/assessments/logic";
import { assessmentText } from "../../src/features/assessments/text";
import type {
  AttemptQuestion,
  StudentStanding,
} from "../../src/features/assessments/types";

const question = (
  id: string,
  selectedOptionKey: string | null = null,
): AttemptQuestion => ({
  id,
  position: 0,
  kind: "MCQ",
  label: null,
  points: 1,
  promptMarkdown: "Q",
  options: [
    { key: "a", label: "A" },
    { key: "b", label: "B" },
  ],
  selectedOptionKey,
});

const standing = (overrides: Partial<StudentStanding>): StudentStanding => ({
  state: "NOT_STARTED",
  openAttemptId: null,
  lastAttemptId: null,
  bestPercent: null,
  attemptCount: 0,
  retakeAvailableAt: null,
  ...overrides,
});

describe("test timer", () => {
  it("corrects the countdown by the server clock offset", () => {
    const offset = clockOffsetMs(
      "2026-12-04T10:00:05Z",
      Date.parse("2026-12-04T10:00:00Z"),
    );
    expect(offset).toBe(5000);
    // The device says 10:00:00, the server 10:00:05: 55 s are left until 10:01:00, not 60.
    expect(
      remainingMs(
        "2026-12-04T10:01:00Z",
        Date.parse("2026-12-04T10:00:00Z"),
        offset,
      ),
    ).toBe(55_000);
    expect(
      remainingMs(
        "2026-12-04T10:01:00Z",
        Date.parse("2026-12-04T10:05:00Z"),
        offset,
      ),
    ).toBe(0);
    expect(clockOffsetMs("not a date", 0)).toBe(0);
  });

  it("formats the countdown and rounds up so 0:00 means time is up", () => {
    expect(formatCountdown(900_000)).toBe("15:00");
    expect(formatCountdown(61_000)).toBe("1:01");
    expect(formatCountdown(400)).toBe("0:01");
    expect(formatCountdown(0)).toBe("0:00");
    expect(formatCountdown(3_725_000)).toBe("1:02:05");
  });

  it("warns at five minutes and one minute, once each", () => {
    expect(timerTone(10 * 60_000)).toBe("normal");
    expect(timerTone(5 * 60_000)).toBe("warning");
    expect(timerTone(60_000)).toBe("danger");
    expect(announcementFor(300_250, 300_000)).toBe(5);
    expect(announcementFor(300_000, 299_750)).toBeNull();
    expect(announcementFor(60_250, 60_000)).toBe(1);
    expect(announcementFor(10_000, 0)).toBeNull();
  });
});

describe("answers", () => {
  it("starts from the saved choices and counts answered questions", () => {
    const questions = [
      question("q1", "a"),
      question("q2"),
      question("q3", "b"),
    ];
    const answers = initialAnswers(questions);
    expect(answers).toEqual({ q1: "a", q3: "b" });
    expect(answeredCount(questions, answers)).toBe(2);
    expect(answeredCount(questions, { ...answers, q2: "a" })).toBe(3);
  });
});

describe("test actions on the skills page", () => {
  const now = Date.parse("2026-12-04T10:00:00Z");

  it("offers start, resume, result, retake or the cooldown", () => {
    expect(testAction(standing({}), now)).toEqual({ kind: "start" });
    expect(
      testAction(standing({ state: "IN_PROGRESS", openAttemptId: "a1" }), now),
    ).toEqual({
      kind: "resume",
      attemptId: "a1",
    });
    expect(
      testAction(standing({ state: "PASSED", lastAttemptId: "a2" }), now),
    ).toEqual({
      kind: "passed",
      attemptId: "a2",
    });
    expect(
      testAction(
        standing({
          state: "FAILED",
          lastAttemptId: "a3",
          retakeAvailableAt: "2026-12-05T10:00:00Z",
        }),
        now,
      ),
    ).toEqual({
      kind: "cooldown",
      until: "2026-12-05T10:00:00Z",
      attemptId: "a3",
    });
    expect(
      testAction(
        standing({
          state: "FAILED",
          lastAttemptId: "a3",
          retakeAvailableAt: "2026-12-04T09:00:00Z",
        }),
        now,
      ),
    ).toEqual({ kind: "retake", attemptId: "a3" });
  });

  it("formats minutes and percentages", () => {
    expect(minutesOf(900)).toBe(15);
    expect(minutesOf(20)).toBe(1);
    expect(formatPercent(83.33)).toBe("83.3%");
    expect(formatPercent(70)).toBe("70%");
  });
});

describe("assessment text", () => {
  it("has the same keys in English and Bangla", () => {
    const keys = (value: object): string[] =>
      Object.entries(value).flatMap(([key, child]) =>
        typeof child === "object" && child !== null
          ? keys(child).map((k) => `${key}.${k}`)
          : [key],
      );
    expect(keys(assessmentText("bn"))).toEqual(keys(assessmentText("en")));
    expect(assessmentText("bn").skills.title).not.toBe(
      assessmentText("en").skills.title,
    );
  });
});
