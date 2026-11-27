/**
 * Remove opções vazias e ajusta o índice da resposta correta para a lista final
 * (ex.: A, "", C com resposta C → ["A", "C"] com resposta 1).
 */
export function buildQuestionOptions(
  rawOptions: (string | null | undefined)[],
  selectedIndex: number
): { options: string[]; correctAnswer: number } | { error: "options" | "correctAnswer"; message: string } {
  const trimmed = rawOptions.map((opt) => (opt ?? "").trim());
  const options = trimmed.filter(Boolean);

  if (options.length < 2) {
    return { error: "options", message: "É necessário pelo menos 2 opções" };
  }
  if (!trimmed[selectedIndex]) {
    return { error: "correctAnswer", message: "A resposta correta precisa ser uma opção preenchida" };
  }

  return { options, correctAnswer: trimmed.slice(0, selectedIndex).filter(Boolean).length };
}

/** Valor de campo numérico opcional: vazio vira `empty` (undefined ou null), o resto vira número. */
export const optionalNumber =
  <E extends undefined | null>(empty: E) =>
  (value: unknown): number | E =>
    value === "" || value === null || value === undefined ? empty : Number(value);
