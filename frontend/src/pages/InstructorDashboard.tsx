import { Navigate } from "react-router-dom";
import { getErrorMessage } from "../api/client";
import { useInstructorStats } from "../api/dashboardQueries";
import { DashboardSection, RecentComments, RecentEnrollments, StatCard } from "../components/dashboard/DashboardParts";
import { EnrollmentsChart } from "../components/dashboard/EnrollmentsChart";
import { useAuth } from "../context/useAuth";

export default function InstructorDashboardPage() {
  const { user } = useAuth();
  const canManage = user?.role === "INSTRUCTOR" || user?.role === "ADMIN";
  const { data: stats, isPending, error } = useInstructorStats(canManage);

  if (!canManage) return <Navigate to="/catalog" replace />;
  if (isPending) return <div className="loading">Carregando dashboard...</div>;
  if (error) return <div className="error">{getErrorMessage(error, "Erro ao carregar estatísticas")}</div>;

  const { totals, averageRatings } = stats;

  return (
    <div className="instructor-dashboard">
      <header className="page-header">
        <div>
          <h1>Dashboard do Instrutor</h1>
          <p className="muted">Acompanhe o desempenho dos seus cursos, alunos, quizzes e avaliações em um só lugar.</p>
        </div>
      </header>

      <div className="stats-grid">
        <StatCard icon="📚" label="Total de Cursos" value={totals.courses} hint={`${totals.publishedCourses} publicados`} />
        <StatCard icon="👥" label="Alunos" value={totals.students} hint={`${totals.enrollments} matrículas`} />
        <StatCard icon="📖" label="Aulas" value={totals.lessons} hint={`${totals.quizzes} quizzes`} />
        <StatCard icon="🏆" label="Certificados" value={totals.certificates} hint="Emitidos" />
        <StatCard
          icon="⭐"
          label="Avaliação Média"
          value={averageRatings.overallAverage.toFixed(1)}
          hint="de 5 estrelas"
        />
        <StatCard icon="💬" label="Comentários" value={totals.comments} hint="Total" />
      </div>

      <div className="dashboard-grid">
        <DashboardSection title="Matrículas (Últimos 30 dias)">
          <EnrollmentsChart days={stats.enrollmentsOverTime} />
        </DashboardSection>

        <DashboardSection title="Taxa de Conclusão por Curso">
          <div className="completion-list">
            {stats.completionRates.length === 0 ? (
              <p className="muted">Nenhum dado disponível</p>
            ) : (
              stats.completionRates.map((course) => (
                <div key={course.courseId} className="completion-item">
                  <div className="completion-header">
                    <strong>{course.courseTitle}</strong>
                    <span className="completion-percentage">{course.completionRate}%</span>
                  </div>
                  <div className="completion-bar">
                    <div className="completion-fill" style={{ width: `${course.completionRate}%` }}></div>
                  </div>
                  <small>
                    {course.completedStudents} de {course.totalStudents} alunos completaram
                  </small>
                </div>
              ))
            )}
          </div>
        </DashboardSection>
      </div>

      <div className="dashboard-grid">
        <DashboardSection title="Desempenho em Quizzes">
          <div className="quiz-performance-list">
            {stats.quizPerformance.length === 0 ? (
              <p className="muted">Nenhum quiz disponível</p>
            ) : (
              stats.quizPerformance.map((quiz) => (
                <div key={quiz.quizId} className="quiz-performance-item">
                  <div className="quiz-performance-header">
                    <div>
                      <strong>{quiz.quizTitle}</strong>
                      <small>{quiz.courseTitle}</small>
                    </div>
                    <div className="quiz-performance-stats">
                      <span className="stat-badge success">{quiz.passedAttempts} aprovados</span>
                      <span className="stat-badge danger">{quiz.failedAttempts} reprovados</span>
                    </div>
                  </div>
                  <div className="quiz-performance-details">
                    <div>
                      <span>Taxa de aprovação: </span>
                      <strong>{quiz.passRate}%</strong>
                    </div>
                    <div>
                      <span>Nota média: </span>
                      <strong>{quiz.averageScore}%</strong>
                    </div>
                    <div>
                      <span>Total de tentativas: </span>
                      <strong>{quiz.totalAttempts}</strong>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </DashboardSection>

        <DashboardSection title="Top Alunos">
          <div className="top-students-list">
            {stats.topStudents.length === 0 ? (
              <p className="muted">Nenhum aluno ainda</p>
            ) : (
              stats.topStudents.map((student, index) => (
                <div key={student.userId} className="top-student-item">
                  <div className="student-rank">#{index + 1}</div>
                  <div className="student-info">
                    <strong>{student.userName}</strong>
                    <small>{student.userEmail}</small>
                  </div>
                  <div className="student-stats">
                    <div className="student-stat">
                      <span className="stat-label">Aulas:</span>
                      <span className="stat-value">{student.lessonsCompleted}</span>
                    </div>
                    <div className="student-stat">
                      <span className="stat-label">Certificados:</span>
                      <span className="stat-value">{student.certificatesEarned}</span>
                    </div>
                    {student.averageQuizScore > 0 && (
                      <div className="student-stat">
                        <span className="stat-label">Nota média:</span>
                        <span className="stat-value">{student.averageQuizScore}%</span>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </DashboardSection>
      </div>

      <div className="dashboard-grid">
        <DashboardSection title="Avaliações dos Cursos">
          <div className="ratings-list">
            {averageRatings.byCourse.length === 0 ? (
              <p className="muted">Nenhuma avaliação ainda</p>
            ) : (
              averageRatings.byCourse.map((rating) => {
                const stars = Math.round(rating.averageRating);
                return (
                  <div key={rating.courseId} className="rating-item">
                    <div className="rating-header">
                      <strong>{rating.courseTitle}</strong>
                      <div className="rating-stars" aria-label={`${rating.averageRating.toFixed(1)} de 5 estrelas`}>
                        {"★".repeat(stars)}
                        {"☆".repeat(5 - stars)}
                        <span className="rating-value">{rating.averageRating.toFixed(1)}</span>
                      </div>
                    </div>
                    <small>
                      {rating.totalReviews} {rating.totalReviews === 1 ? "avaliação" : "avaliações"}
                    </small>
                  </div>
                );
              })
            )}
          </div>
        </DashboardSection>

        <DashboardSection title="Matrículas Recentes">
          <RecentEnrollments enrollments={stats.recentEnrollments} />
        </DashboardSection>
      </div>

      <DashboardSection title="Comentários Recentes" fullWidth>
        <RecentComments comments={stats.recentComments} />
      </DashboardSection>
    </div>
  );
}
