import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { getErrorMessage } from "../api/client";
import { useInstructorCourses } from "../api/courseQueries";
import { useAuth } from "../context/useAuth";
import { Pagination } from "../components/Pagination";
import { PageHeader } from "../components/PageHeader";
import { EmptyState } from "../components/EmptyState";
import { DIFFICULTY_LABELS, STATUS_LABELS, labelOf } from "../utils/labels";

export default function InstructorCoursesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const canManage = user?.role === "INSTRUCTOR" || user?.role === "ADMIN";
  // Admin vê todos os cursos; instrutor vê apenas os seus (inclusive rascunhos).
  const coursesQuery = useInstructorCourses(page, user?.role === "ADMIN" ? undefined : user?.id, canManage);

  if (!canManage) return <Navigate to="/catalog" replace />;
  if (coursesQuery.isPending) return <div className="loading">Carregando cursos...</div>;
  if (coursesQuery.isError) return <p className="error">{getErrorMessage(coursesQuery.error, "Erro ao carregar cursos")}</p>;

  const { courses, pagination } = coursesQuery.data;
  const totalPages = pagination.totalPages;

  return (
    <div className="instructor-courses">
      <PageHeader
        title="Meus Cursos"
        subtitle="Gerencie os cursos que você ministra: edite conteúdo, acompanhe alunos e publique novos materiais."
        actions={
          <button onClick={() => navigate("/instructor/courses/new")} className="btn-primary">
            + Novo Curso
          </button>
        }
      />

      {courses.length === 0 ? (
        <EmptyState
          title="Nenhum curso encontrado"
          description="Crie seu primeiro curso para começar a ensinar e acompanhar seus alunos."
        >
          <button onClick={() => navigate("/instructor/courses/new")} className="btn-primary">
            Criar Primeiro Curso
          </button>
        </EmptyState>
      ) : (
        <div className="course-grid">
          {courses.map((course) => (
            <div key={course.id} className="course-card">
              <Link to={`/course/${course.id}`} style={{ textDecoration: "none", color: "inherit" }}>
                {course.coverImageUrl ? (
                  <img src={course.coverImageUrl} alt={course.title} />
                ) : (
                  <div className="placeholder-img">Sem capa</div>
                )}
                <div className="course-body">
                  <h3>{course.title}</h3>
                  <p className="muted">{course.description}</p>
                  <div className="course-meta">
                    <span className={`status-badge status-${course.status?.toLowerCase()}`}>
                      {labelOf(STATUS_LABELS, course.status)}
                    </span>
                    <span>{labelOf(DIFFICULTY_LABELS, course.difficulty)}</span>
                    <span>{course.durationHours}h</span>
                  </div>
                </div>
              </Link>
              <div className="course-actions">
                <button
                  onClick={() => navigate(`/instructor/courses/${course.id}/edit`)}
                  className="btn-secondary"
                >
                  Editar
                </button>
                <button
                  onClick={() => navigate(`/instructor/courses/${course.id}/content`)}
                  className="btn-secondary"
                >
                  Conteúdo
                </button>
                <button
                  onClick={() => navigate(`/instructor/courses/${course.id}/students`)}
                  className="btn-secondary"
                >
                  Alunos
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onChange={setPage} />
    </div>
  );
}

