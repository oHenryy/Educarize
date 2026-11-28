import { describe, expect, it } from "vitest";
import { isStaff } from "./roles";

describe("isStaff", () => {
  it("vale para instrutores e administradores", () => {
    expect(isStaff("INSTRUCTOR")).toBe(true);
    expect(isStaff("ADMIN")).toBe(true);
  });

  it("não vale para alunos nem sem usuário", () => {
    expect(isStaff("STUDENT")).toBe(false);
    expect(isStaff(undefined)).toBe(false);
  });
});
