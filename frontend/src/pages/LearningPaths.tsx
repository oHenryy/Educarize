import { useState } from "react";
import { Link } from "react-router-dom";
import { getErrorMessage } from "../api/client";
import { useLearningPaths } from "../api/pathQueries";
import { useAuth } from "../context/useAuth";
import { PageHeader } from "../components/PageHeader";
import { EmptyState } from "../components/EmptyState";
import { DIFFICULTY_LABELS, labelOf } from "../utils/labels";

export default function LearningPathsPage() {
  const { user } = useAuth();
  const [filter, setFilter] = useState<"all" | "my">("all");
  const pathsQuery = useLearningPaths(user ? filter : "all");

  if (pathsQuery.isPending) {
    return <div className="loading">Carregando trilhas...</div>;
  }

  if (pathsQuery.isError) {
    return <div className="error">{getErrorMessage(pathsQuery.error, "Erro ao carregar trilhas")}</div>;
  }

  const learningPaths = pathsQuery.data;

  return (
    <div className="learning-paths-page">
      <PageHeader
        title="Trilhas de Aprendizado"
        subtitle="Siga jornadas estruturadas de cursos ou veja as trilhas criadas por você."
        actions={
          user ? (
            <div className="filter-tabs">
              <button
                className={filter === "all" ? "active" : ""}
                onClick={() => setFilter("all")}
              >
                Todas as Trilhas
              </button>
              <button
                className={filter === "my" ? "active" : ""}
                onClick={() => setFilter("my")}
              >
                Minhas Trilhas
              </button>
            </div>
          ) : null
        }
      />

      {learningPaths.length === 0 ? (
        <EmptyState
          title={filter === "my" ? "Você ainda não está em nenhuma trilha" : "Nenhuma trilha de aprendizado disponível"}
        />
      ) : (
        <div className="learning-paths-grid">
          {learningPaths.map((path) => (
            <div key={path.id} className="learning-path-card">
              <Link to={`/learning-paths/${path.id}`} style={{ textDecoration: "none", color: "inherit" }}>
                {path.coverImageUrl ? (
                  <img src={path.coverImageUrl} alt={path.title} className="path-cover" />
                ) : (
                  <div className="path-cover-placeholder">📚</div>
                )}
                <div className="path-body">
                  <h3>{path.title}</h3>
                  {path.description && <p className="muted">{path.description}</p>}
                  <div className="path-meta">
                    {path.difficulty && (
                      <span className="difficulty-badge">{labelOf(DIFFICULTY_LABELS, path.difficulty)}</span>
                    )}
                    {!!path.estimatedHours && <span>{path.estimatedHours}h estimadas</span>}
                    {path._count && (
                      <span>{path._count.enrollments} {path._count.enrollments === 1 ? "aluno" : "alunos"}</span>
                    )}
                  </div>
                  <div className="path-instructor">
                    <small className="muted">
                      Por: {path.instructor?.name || "N/D"}
                    </small>
                  </div>
                  {path.courses && path.courses.length > 0 && (
                    <div className="path-courses-count">
                      <small>{path.courses.length} {path.courses.length === 1 ? "curso" : "cursos"}</small>
                    </div>
                  )}
                </div>
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

