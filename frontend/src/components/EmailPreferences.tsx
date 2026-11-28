import { useEmailPreferences, useUpdateEmailPreference } from "../api/accountQueries";
import { getErrorMessage } from "../api/client";
import { useAuth } from "../context/useAuth";
import { useToast } from "../context/useToast";
import type { NotificationCategory } from "../types";

const CATEGORY_INFO: Record<NotificationCategory, { label: string; hint: string }> = {
  MESSAGE: { label: "Mensagens diretas", hint: "Só quando você não está com o Educarize aberto." },
  COMMENT: { label: "Comentários e respostas", hint: "Respostas aos seus comentários e dúvidas nas suas aulas." },
  CERTIFICATE: { label: "Certificados", hint: "Quando um certificado seu é emitido." },
  REVIEW: { label: "Avaliações", hint: "Novas avaliações nos cursos que você criou." },
  QUIZ: { label: "Resultados de quizzes", hint: "Aprovação ou reprovação em cada tentativa." },
  ENROLLMENT: { label: "Matrículas", hint: "Suas matrículas e novos alunos nos seus cursos e trilhas." },
  PROGRESS: { label: "Progresso", hint: "Cada aula concluída e trilhas finalizadas." },
};

/** Escolha, por assunto, de quais notificações também chegam por e-mail. */
export default function EmailPreferences() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const preferencesQuery = useEmailPreferences();
  const { update, isPending } = useUpdateEmailPreference();

  const toggle = (category: NotificationCategory, email: boolean) =>
    update(
      { category, email },
      {
        onSuccess: () => showToast("Preferência salva.", "success"),
        onError: (err) => showToast(getErrorMessage(err, "Erro ao salvar preferência"), "error"),
      }
    );

  return (
    <div className="email-preferences">
      <h3>Notificações por e-mail</h3>
      <p className="muted">
        Todas as notificações continuam aparecendo no sino. Escolha quais também devem chegar em {user?.email}.
      </p>
      {!user?.emailVerifiedAt && (
        <p className="warning-text">Confirme seu e-mail para começar a receber as notificações por e-mail.</p>
      )}
      {preferencesQuery.isPending ? (
        <p className="muted">Carregando...</p>
      ) : preferencesQuery.isError ? (
        <p className="error">{getErrorMessage(preferencesQuery.error, "Erro ao carregar preferências")}</p>
      ) : (
        <ul>
          {preferencesQuery.data.map(({ category, email }) => (
            <li key={category}>
              <label>
                <input
                  type="checkbox"
                  checked={email}
                  disabled={isPending}
                  onChange={(e) => toggle(category, e.target.checked)}
                />
                <span>
                  <strong>{CATEGORY_INFO[category].label}</strong>
                  <small className="muted">{CATEGORY_INFO[category].hint}</small>
                </span>
              </label>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
