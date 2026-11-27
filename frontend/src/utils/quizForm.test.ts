import { describe, expect, it } from "vitest";
import { buildQuestionOptions, optionalNumber } from "./quizForm";

describe("buildQuestionOptions", () => {
  it("remove opções vazias e reajusta o índice da resposta", () => {
    expect(buildQuestionOptions(["A", "B", "", "D"], 3)).toEqual({ options: ["A", "B", "D"], correctAnswer: 2 });
    expect(buildQuestionOptions([" A ", "B"], 0)).toEqual({ options: ["A", "B"], correctAnswer: 0 });
  });

  it("exige duas opções e uma resposta preenchida", () => {
    expect(buildQuestionOptions(["A", "", "", ""], 0)).toMatchObject({ error: "options" });
    expect(buildQuestionOptions(["A", "B", "", ""], 2)).toMatchObject({ error: "correctAnswer" });
  });
});

describe("optionalNumber", () => {
  it("converte texto em número e vazio no valor escolhido", () => {
    expect(optionalNumber(undefined)("15")).toBe(15);
    expect(optionalNumber(undefined)("")).toBeUndefined();
    expect(optionalNumber(null)("")).toBeNull();
    expect(Number.isNaN(optionalNumber(null)("abc"))).toBe(true);
  });
});
