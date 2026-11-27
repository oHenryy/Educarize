import { useNavigate, useParams, Link } from "react-router-dom";
import { getErrorMessage } from "../api/client";
import { useEnrollInPath, useLearningPath, usePathProgress } from "../api/pathQueries";
import { useAuth } from "../context/useAuth";
import type { LearningPathCourse } from "../types";
import { useToast } from "../context/useToast";
import { DIFFICULTY_LABELS, labelOf } from "../utils/labels";

export default function LearningPathDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const pathQuery = useLearningPath(id);
  const { data: progress } = usePathProgress(id, !!user);
  const enroll = useEnrollInPath(id ?? "");
  const isEnrolled = !!progress;

  const handleEnroll = () => {
    if (!user) {
      navigate("/login");
      return;
    }
    enroll.mutate(undefined, {
      onError: (err) => showToast(getErrorMessage(err, "Erro ao se matricular na trilha"), "error"),
    });
  };

  if (pathQuery.isPending) {
    return <div className="loading">Carregando trilha...</div>;
  }

  if (pathQuery.isError || !pathQuery.data) {
    return <div className="error">{getErrorMessage(pathQuery.error, "Trilha não encontrada")}</div>;
  }

  const learningPath = pathQuery.data;

  return (
    <div className="learning-path-detail">
      <div className="path-header">
        {learningPath.coverImageUrl ? (
          <img src={learningPath.coverImageUrl} alt={learningPath.title} className="path-cover-large" />
        ) : (
          <div className="path-cover-large-placeholder">📚</div>
        )}
        <div className="path-header-content">
          <h1>{learningPath.title}</h1>
          {learningPath.description && <p className="path-description">{learningPath.description}</p>}
          <div className="path-header-meta">
            {learningPath.difficulty && (
              <span className="difficulty-badge">{labelOf(DIFFICULTY_LABELS, learningPath.difficulty)}</span>
            )}
            {!!learningPath.estimatedHours && <span>⏱️ {learningPath.estimatedHours}h estimadas</span>}
            {learningPath._count && (
              <span>👥 {learningPath._count.enrollments} {learningPath._count.enrollments === 1 ? "aluno" : "alunos"}</span>
            )}
          </div>
          <div className="path-instructor-info">
            <strong>Instrutor:</strong> {learningPath.instructor?.name || "N/D"}
          </div>
          {!isEnrolled && learningPath.status === "PUBLISHED" && (
            <button
              onClick={handleEnroll}
              disabled={enroll.isPending}
              className="btn-primary"
            >
              {enroll.isPending ? "Matriculando..." : "Matricular-se na Trilha"}
            </button>
          )}
          {progress && (
            <div className="progress-section">
              <div className="progress-header">
                <h3>Seu Progresso</h3>
                <span className="progress-percentage">{progress.progress}%</span>
              </div>
              <div className="progress-bar">
                <div
                  className="progress-fill"
                  style={{ width: `${progress.progress}%` }}
                ></div>
              </div>
              <div className="progress-stats">
                <span>{progress.completedCourses} de {progress.totalCourses} cursos concluídos</span>
                <span>{progress.completedLessons} de {progress.totalLessons} aulas concluídas</span>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="path-courses-section">
        <h2>Cursos da Trilha</h2>
        {learningPath.courses && learningPath.courses.length > 0 ? (
          <div className="path-courses-list">
            {learningPath.courses.map((pathCourse: LearningPathCourse, index: number) => (
              <div key={pathCourse.id} className="path-course-item">
                <div className="course-order">{index + 1}</div>
                <div className="course-content">
                  <Link to={`/course/${pathCourse.course.id}`}>
                    <h4>{pathCourse.course.title}</h4>
                  </Link>
                  {pathCourse.course.coverImageUrl && (
                    <img
                      src={pathCourse.course.coverImageUrl}
                      alt={pathCourse.course.title}
                      className="course-thumbnail"
                    />
                  )}
                  <div className="course-meta">
                    {!!pathCourse.course.durationHours && <span>{pathCourse.course.durationHours}h</span>}
                    {pathCourse.course.difficulty && (
                      <span>{labelOf(DIFFICULTY_LABELS, pathCourse.course.difficulty)}</span>
                    )}
                    {pathCourse.isRequired && (
                      <span className="required-badge">Obrigatório</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="muted">Nenhum curso adicionado a esta trilha ainda.</p>
        )}
      </div>
    </div>
  );
}

