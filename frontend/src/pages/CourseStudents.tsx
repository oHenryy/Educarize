import { useNavigate, useParams } from "react-router-dom";
import { getErrorMessage, getErrorStatus } from "../api/client";
import { useCourse, useCourseStudents } from "../api/courseQueries";

export default function CourseStudentsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const studentsQuery = useCourseStudents(id);
  // O título vem do mesmo cache da página do curso.
  const { data: course } = useCourse(id);

  if (studentsQuery.isPending) return <div className="loading">Carregando alunos...</div>;
  if (studentsQuery.isError) {
    return (
      <p className="error">
        {getErrorStatus(studentsQuery.error) === 403
          ? "Você não tem permissão para ver os alunos deste curso"
          : getErrorMessage(studentsQuery.error, "Erro ao carregar alunos")}
      </p>
    );
  }

  const enrollments = studentsQuery.data;
  const courseTitle = course?.title ?? "";

  return (
    <div className="course-students">
      <div className="page-header">
        <div>
          <button onClick={() => navigate(-1)} className="btn-secondary">
            ← Voltar
          </button>
          <h2>Alunos Matriculados</h2>
          <p className="muted">{courseTitle}</p>
        </div>
      </div>

      {enrollments.length === 0 ? (
        <div className="empty-state">
          <p>Nenhum aluno matriculado neste curso ainda.</p>
        </div>
      ) : (
        <div className="students-list">
          <div className="students-header">
            <span>Total: {enrollments.length} aluno(s)</span>
          </div>
          <table className="students-table">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Email</th>
                <th>Data de Matrícula</th>
              </tr>
            </thead>
            <tbody>
              {enrollments.map((enrollment) => (
                <tr key={enrollment.id}>
                  <td>
                    <div className="student-info">
                      {enrollment.user.avatarUrl ? (
                        <img
                          src={enrollment.user.avatarUrl}
                          alt={enrollment.user.name}
                          className="student-avatar"
                        />
                      ) : (
                        <div className="student-avatar-placeholder">
                          {enrollment.user.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <span>{enrollment.user.name}</span>
                    </div>
                  </td>
                  <td>{enrollment.user.email}</td>
                  <td>
                    {new Date(enrollment.enrolledAt).toLocaleDateString("pt-BR")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

