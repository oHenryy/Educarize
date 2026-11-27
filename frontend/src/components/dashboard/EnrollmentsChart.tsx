import { formatDayKey } from "../../utils/date";

/** Barras de matrículas por dia (`date` é o dia, "2026-11-05"). */
export function EnrollmentsChart({ days }: { days: { date: string; count: number }[] }) {
  const maxCount = Math.max(...days.map((day) => day.count), 1);

  return (
    <div className="chart-container">
      <div className="simple-chart">
        {days.map((day) => {
          const label = formatDayKey(day.date);
          return (
            <div key={day.date} className="chart-bar-container">
              <div
                className="chart-bar"
                style={{ height: `${Math.max((day.count / maxCount) * 100, 2)}%` }}
                title={`${label}: ${day.count} matrícula${day.count !== 1 ? "s" : ""}`}
              >
                {day.count > 0 && <span className="chart-value">{day.count}</span>}
              </div>
              <small className="chart-label">{label}</small>
            </div>
          );
        })}
      </div>
    </div>
  );
}
