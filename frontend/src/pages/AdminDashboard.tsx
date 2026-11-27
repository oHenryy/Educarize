import { getErrorMessage } from "../api/client";
import { useAdminStats } from "../api/dashboardQueries";
import {
  CountList,
  DashboardSection,
  RecentComments,
  RecentEnrollments,
  RecentList,
  StatCard,
} from "../components/dashboard/DashboardParts";
import { formatDate } from "../utils/date";
import { DIFFICULTY_LABELS, ROLE_LABELS, STATUS_LABELS, labelOf } from "../utils/labels";

export default function AdminDashboardPage() {
  const { data: stats, isPending, error } = useAdminStats();

  if (isPending) return <div className="loading">Carregando dashboard...</div>;
  if (error) return <div className="error">{getErrorMessage(error, "Erro ao carregar estatísticas")}</div>;

  const { totals, quizStats, progressStats } = stats;
  const totalQuizAttempts = quizStats.passed + quizStats.failed;
  const quizPassRate = totalQuizAttempts > 0 ? Math.round((quizStats.passed / totalQuizAttempts) * 100) : 0;

  return (
    <div className="admin-dashboard">
      <header className="page-header">
        <div>
          <h1>Dashboard Administrativo</h1>
          <p className="muted">
            Visão geral de usuários, cursos, matrículas, progresso, quizzes e atividade recente em toda a plataforma.
          </p>
        </div>
      </header>

      <div className="stats-grid">
        <StatCard icon="👥" label="Usuários" value={totals.users} />
        <StatCard icon="📚" label="Cursos" value={totals.courses} />
        <StatCard icon="📝" label="Matrículas" value={totals.enrollments} />
        <StatCard icon="🎓" label="Aulas" value={totals.lessons} />
        <StatCard icon="📊" label="Módulos" value={totals.modules} />
        <StatCard icon="❓" label="Quizzes" value={totals.quizzes} />
        <StatCard icon="💬" label="Comentários" value={totals.comments} />
        <StatCard icon="🏆" label="Certificados" value={totals.certificates} />
      </div>

      <div className="dashboard-grid">
        <DashboardSection title="Estatísticas de Progresso">
          <div className="engagement-stats">
            <Engagement label="Aulas Concluídas" value={progressStats.completedLessons} />
            <Engagement label="Total de Progresso" value={progressStats.totalProgress} />
            <Engagement label="Taxa de Conclusão" value={`${progressStats.completionRate}%`} />
          </div>
        </DashboardSection>

        <DashboardSection title="Estatísticas de Quizzes">
          <div className="engagement-stats">
            <Engagement label="Tentativas Aprovadas" value={quizStats.passed} tone="success" />
            <Engagement label="Tentativas Reprovadas" value={quizStats.failed} tone="danger" />
            <Engagement label="Taxa de Aprovação" value={`${quizPassRate}%`} />
            <Engagement label="Nota Média" value={`${Math.round(quizStats.averageScore)}%`} />
          </div>
        </DashboardSection>
      </div>

      <div className="dashboard-grid">
        <DashboardSection title="Usuários por Papel">
          <CountList
            items={stats.usersByRole.map((item) => ({
              key: item.role,
              label: labelOf(ROLE_LABELS, item.role),
              count: item.count,
            }))}
          />
        </DashboardSection>

        <DashboardSection title="Cursos por Status">
          <CountList
            items={stats.coursesByStatus.map((item) => ({
              key: item.status,
              label: labelOf(STATUS_LABELS, item.status),
              count: item.count,
            }))}
          />
        </DashboardSection>

        <DashboardSection title="Cursos por Dificuldade">
          <CountList
            items={stats.coursesByDifficulty.map((item) => ({
              key: item.difficulty,
              label: labelOf(DIFFICULTY_LABELS, item.difficulty),
              count: item.count,
            }))}
          />
        </DashboardSection>

        {stats.coursesByCategory.length > 0 && (
          <DashboardSection title="Cursos por Categoria">
            <CountList
              items={stats.coursesByCategory.slice(0, 5).map((item, index) => ({
                key: item.categoryId ?? `no-category-${index}`,
                label: item.categoryName,
                count: item.count,
              }))}
            />
          </DashboardSection>
        )}
      </div>

      {stats.topCourses.length > 0 && (
        <DashboardSection title="Cursos Mais Populares" fullWidth>
          <div className="top-courses-list">
            {stats.topCourses.map((course, index) => (
              <div key={course.id} className="top-course-item">
                <div className="top-course-rank">#{index + 1}</div>
                <div className="top-course-content">
                  <strong>{course.title}</strong>
                  <small>
                    {course.instructor} • {course.category}
                  </small>
                </div>
                <div className="top-course-enrollments">
                  <span className="enrollment-badge">{course.enrollments} matrículas</span>
                </div>
              </div>
            ))}
          </div>
        </DashboardSection>
      )}

      <div className="dashboard-grid">
        <DashboardSection title="Usuários Recentes">
          <RecentList empty="Nenhum usuário recente">
            {stats.recentUsers.map((user) => (
              <div key={user.id} className="recent-item">
                <div className="recent-item-content">
                  <strong>{user.name}</strong>
                  <small>{user.email}</small>
                </div>
                <div className="recent-item-meta">
                  <span className={`badge role-${user.role.toLowerCase()}`}>{labelOf(ROLE_LABELS, user.role)}</span>
                  <small>{formatDate(user.createdAt)}</small>
                </div>
              </div>
            ))}
          </RecentList>
        </DashboardSection>

        <DashboardSection title="Cursos Recentes">
          <RecentList empty="Nenhum curso recente">
            {stats.recentCourses.map((course) => (
              <div key={course.id} className="recent-item">
                <div className="recent-item-content">
                  <strong>{course.title}</strong>
                  <small>
                    Por {course.instructor.name} • {course._count.modules} módulos • {course._count.enrollments} matrículas
                  </small>
                </div>
                <div className="recent-item-meta">
                  <span className={`badge status-${course.status.toLowerCase()}`}>
                    {labelOf(STATUS_LABELS, course.status)}
                  </span>
                  <small>{formatDate(course.createdAt)}</small>
                </div>
              </div>
            ))}
          </RecentList>
        </DashboardSection>
      </div>

      <div className="dashboard-grid">
        <DashboardSection title="Matrículas Recentes">
          <RecentEnrollments enrollments={stats.recentEnrollments} />
        </DashboardSection>
        <DashboardSection title="Comentários Recentes">
          <RecentComments comments={stats.recentComments} />
        </DashboardSection>
      </div>
    </div>
  );
}

function Engagement({ label, value, tone }: { label: string; value: number | string; tone?: "success" | "danger" }) {
  return (
    <div className="engagement-item">
      <span className="engagement-label">{label}</span>
      <span className={`engagement-value${tone ? ` ${tone}` : ""}`}>{value}</span>
    </div>
  );
}
