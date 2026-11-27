import type { ReactNode } from "react";
import type { RecentComment, RecentEnrollment } from "../../api/dashboardQueries";
import { formatDateTime } from "../../utils/date";

/** Cartão de número do topo dos painéis. */
export function StatCard({ icon, label, value, hint }: { icon: string; label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="stat-card">
      <div className="stat-icon">{icon}</div>
      <div className="stat-content">
        <h3>{label}</h3>
        <p className="stat-number">{value}</p>
        {hint && <small>{hint}</small>}
      </div>
    </div>
  );
}

export function DashboardSection({ title, fullWidth, children }: { title: string; fullWidth?: boolean; children: ReactNode }) {
  return (
    <section className={`dashboard-section${fullWidth ? " full-width" : ""}`}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

/** Lista "rótulo: quantidade" (usuários por papel, cursos por status...). */
export function CountList({ items }: { items: { key: string; label: string; count: number }[] }) {
  return (
    <div className="status-stats">
      {items.map((item) => (
        <div key={item.key} className="status-item">
          <span className="status-name">{item.label}</span>
          <span className="status-count">{item.count}</span>
        </div>
      ))}
    </div>
  );
}

/** Lista de itens recentes com título, detalhe e data (ou outro conteúdo) à direita. */
export function RecentList({ empty, children }: { empty: string; children: ReactNode[] }) {
  if (children.length === 0) return <p className="muted">{empty}</p>;
  return <div className="recent-list">{children}</div>;
}

export function RecentEnrollments({ enrollments }: { enrollments: RecentEnrollment[] }) {
  return (
    <RecentList empty="Nenhuma matrícula recente">
      {enrollments.map((enrollment) => (
        <div key={enrollment.id} className="recent-item">
          <div className="recent-item-content">
            <strong>{enrollment.userName}</strong>
            <small>{enrollment.courseTitle}</small>
          </div>
          <div className="recent-item-meta">
            <small>{formatDateTime(enrollment.enrolledAt)}</small>
          </div>
        </div>
      ))}
    </RecentList>
  );
}

export function RecentComments({ comments }: { comments: RecentComment[] }) {
  return (
    <RecentList empty="Nenhum comentário recente">
      {comments.map((comment) => (
        <div key={comment.id} className="recent-item">
          <div className="recent-item-content">
            <strong>{comment.userName}</strong>
            <small>
              {comment.courseTitle} • {comment.lessonTitle}
            </small>
            <p className="comment-preview">{comment.content}</p>
          </div>
          <div className="recent-item-meta">
            <small>{formatDateTime(comment.createdAt)}</small>
          </div>
        </div>
      ))}
    </RecentList>
  );
}
