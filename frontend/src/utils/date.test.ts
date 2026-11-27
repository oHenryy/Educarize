import { describe, expect, it } from "vitest";
import { formatDayKey, formatRelativeDate } from "./date";

describe("formatRelativeDate", () => {
  const now = new Date("2026-10-10T12:00:00Z");
  const ago = (ms: number) => new Date(now.getTime() - ms).toISOString();

  it("usa minutos, horas e dias para datas recentes", () => {
    expect(formatRelativeDate(ago(5 * 60 * 1000), now)).toBe("5 min atrás");
    expect(formatRelativeDate(ago(3 * 60 * 60 * 1000), now)).toBe("3h atrás");
    expect(formatRelativeDate(ago(26 * 60 * 60 * 1000), now)).toBe("Ontem");
    expect(formatRelativeDate(ago(4 * 24 * 60 * 60 * 1000), now)).toBe("4 dias atrás");
  });

  it("mostra a data depois de uma semana e não fica negativo com relógios adiantados", () => {
    expect(formatRelativeDate("2026-09-01T12:00:00Z", now)).toBe(new Date("2026-09-01T12:00:00Z").toLocaleDateString("pt-BR"));
    expect(formatRelativeDate(new Date(now.getTime() + 60_000).toISOString(), now)).toBe("0 min atrás");
  });
});

describe("formatDayKey", () => {
  it("mostra dia e mês sem passar pelo fuso horário", () => {
    expect(formatDayKey("2026-11-05")).toBe("05/11");
    expect(formatDayKey("2026-01-01")).toBe("01/01");
  });
});
