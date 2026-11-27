import { describe, expect, it } from "vitest";
import { DIFFICULTY_LABELS, ROLE_LABELS, STATUS_LABELS, labelOf, optionsOf } from "./labels";

describe("rótulos", () => {
  it("traduz valores conhecidos", () => {
    expect(labelOf(ROLE_LABELS, "INSTRUCTOR")).toBe("Instrutor");
    expect(labelOf(DIFFICULTY_LABELS, "BEGINNER")).toBe("Iniciante");
    expect(labelOf(STATUS_LABELS, "SUSPENDED")).toBe("Suspenso");
  });

  it("mantém valores desconhecidos e usa o padrão para vazios", () => {
    expect(labelOf(ROLE_LABELS, "MODERATOR")).toBe("MODERATOR");
    expect(labelOf(DIFFICULTY_LABELS, null, "Iniciante")).toBe("Iniciante");
    expect(labelOf(DIFFICULTY_LABELS, undefined)).toBe("");
  });

  it("gera opções na ordem do mapa", () => {
    expect(optionsOf(DIFFICULTY_LABELS)).toEqual([
      { value: "BEGINNER", label: "Iniciante" },
      { value: "INTERMEDIATE", label: "Intermediário" },
      { value: "ADVANCED", label: "Avançado" },
    ]);
  });
});
