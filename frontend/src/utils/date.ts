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
