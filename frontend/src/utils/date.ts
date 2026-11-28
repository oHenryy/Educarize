const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Data relativa curta ("5 min atrás", "Ontem"); depois de uma semana, a data no formato brasileiro. */
export function formatRelativeDate(dateString: string, now: Date = new Date()): string {
  const date = new Date(dateString);
  const diff = Math.max(0, now.getTime() - date.getTime());
  const days = Math.floor(diff / DAY);

  if (days === 0) {
    const hours = Math.floor(diff / HOUR);
    if (hours === 0) return `${Math.floor(diff / MINUTE)} min atrás`;
    return `${hours}h atrás`;
  }
  if (days === 1) return "Ontem";
  if (days < 7) return `${days} dias atrás`;
  return date.toLocaleDateString("pt-BR");
}

/** Data no formato brasileiro ("05/11/2026"). */
export function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

/** Data e hora no formato brasileiro ("05/11/2026, 14:30"). */
export function formatDateTime(dateString: string): string {
  return new Date(dateString).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Dia e mês ("05/11"). */
export function formatShortDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}

/** Dia, mês e hora ("05/11, 14:30"), para mensagens. */
export function formatShortDateTime(dateString: string): string {
  return new Date(dateString).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

/**
 * Dia e mês ("05/11") de uma data sem hora ("2026-11-05"). Lida como texto: `new Date("2026-11-05")` é meia-noite
 * em UTC, que no Brasil ainda é o dia anterior.
 */
export function formatDayKey(dayKey: string): string {
  const [, month, day] = dayKey.split("-");
  return `${day}/${month}`;
}
