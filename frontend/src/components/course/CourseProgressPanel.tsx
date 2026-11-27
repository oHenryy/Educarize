import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api, getErrorMessage } from "../../api/client";
import { useCourseCertificate, useCourseProgress, type CertificateSummary } from "../../api/courseQueries";
import { queryKeys } from "../../api/queryClient";
import { useToast } from "../../context/useToast";

type CourseProgressPanelProps = { courseId: string; courseTitle: string };

/** Progresso do aluno no curso e o certificado (baixar, apagar, gerar ou o que falta para obtê-lo). */
export default function CourseProgressPanel({ courseId, courseTitle }: CourseProgressPanelProps) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { data: progress } = useCourseProgress(courseId, true);
  const certificateQuery = useCourseCertificate(courseId, true);
  const certificate = certificateQuery.data ?? null;

  // Aviso único para qualquer origem do certificado (última aula, vídeo assistido, quiz ou botão).
  const previousCertificateId = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    if (!certificateQuery.isSuccess) return;
    const currentId = certificate?.id ?? null;
    if (previousCertificateId.current === null && currentId) {
      showToast("🎉 Certificado gerado com sucesso!", "success");
    }
    previousCertificateId.current = currentId;
  }, [certificate?.id, certificateQuery.isSuccess, showToast]);

  const refreshCertificates = () => queryClient.invalidateQueries({ queryKey: queryKeys.myCertificates });

  const generate = useMutation({
    mutationFn: () => api.post<CertificateSummary>("/certificates/generate", { courseId }),
    onSuccess: refreshCertificates,
    onError: (err) =>
      showToast(getErrorMessage(err, "Erro ao gerar certificado. Verifique se todas as aulas foram concluídas."), "error"),
  });

  const remove = useMutation({
    mutationFn: (certificateId: string) => api.delete(`/certificates/${certificateId}`),
    onSuccess: async () => {
      await refreshCertificates();
      showToast("Certificado deletado com sucesso!", "success");
    },
    onError: (err) => showToast(getErrorMessage(err, "Erro ao deletar certificado"), "error"),
  });

  const handleDownload = async () => {
    if (!certificate) return;
    try {
      // O download exige a sessão, então é feito pela API e aberto como blob.
      const res = await api.get(`/certificates/${certificate.id}/download`, { responseType: "blob" });
      const url = URL.createObjectURL(res.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `certificado_${courseTitle.replace(/\s+/g, "_") || "curso"}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      showToast("Erro ao baixar certificado", "error");
    }
  };

  const handleDelete = () => {
    if (!certificate) return;
    if (!confirm("Tem certeza que deseja deletar este certificado? Você poderá gerar um novo depois.")) return;
    remove.mutate(certificate.id);
  };

  if (!progress) return null;
  const completed = progress.progressPercentage === 100;
  const pendingQuizzes = progress.pendingQuizzes ?? [];

  return (
    <div className="progress-info">
      <div className="progress-header">
        <strong>Progresso do Curso</strong>
        <span>{progress.progressPercentage}%</span>
      </div>
      <div className="progress-bar">
        <div className="progress-fill" style={{ width: `${progress.progressPercentage}%` }}></div>
      </div>
      <p className="progress-text">
        {progress.completedLessons} de {progress.totalLessons} aulas concluídas
      </p>

      {completed && certificate && (
        <div className="certificate-section">
          <div className="certificate-badge">
            <span>🏆</span>
            <div>
              <strong>Certificado Disponível!</strong>
              <small>Você completou este curso com sucesso</small>
              <small>
                Código de verificação:{" "}
                <Link to={`/certificates/verify/${certificate.verificationCode}`}>{certificate.verificationCode}</Link>
              </small>
            </div>
          </div>
          <div style={{ display: "flex", gap: "8px", flexDirection: "column" }}>
            <button onClick={handleDownload} className="btn-primary">
              📥 Baixar Certificado
            </button>
            <button onClick={handleDelete} className="btn-secondary" style={{ fontSize: "0.9em" }} disabled={remove.isPending}>
              🗑️ Deletar Certificado
            </button>
          </div>
        </div>
      )}

      {completed && !certificate && pendingQuizzes.length > 0 && (
        <div className="certificate-section">
          <div className="certificate-badge">
            <span>📝</span>
            <div>
              <strong>Aulas concluídas!</strong>
              <small>Para obter o certificado, seja aprovado nos quizzes:</small>
              <small>{pendingQuizzes.map((q) => q.title).join(", ")}</small>
            </div>
          </div>
        </div>
      )}

      {completed && !certificate && pendingQuizzes.length === 0 && certificateQuery.isSuccess && (
        <div className="certificate-section">
          <div className="certificate-badge">
            <span>🎉</span>
            <div>
              <strong>Parabéns! Curso Concluído!</strong>
              <small>Clique no botão abaixo para gerar seu certificado</small>
            </div>
          </div>
          <button onClick={() => generate.mutate()} className="btn-primary" disabled={generate.isPending}>
            {generate.isPending ? "Gerando..." : "Gerar Certificado Agora"}
          </button>
        </div>
      )}
    </div>
  );
}
