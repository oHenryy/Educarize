import { useState } from "react";
import { z } from "zod";
import { PASSWORD_MIN_LENGTH, adminResetPasswordFields } from "@shared/account";
import { useAdminUserMutations, useTransferCandidates, type AdminUser } from "../../api/adminQueries";
import { getErrorMessage } from "../../api/client";
import { useToast } from "../../context/useToast";
import { formatDate } from "../../utils/date";
import { ROLE_LABELS, labelOf, optionsOf } from "../../utils/labels";

const resetPasswordSchema = z.object(adminResetPasswordFields);

/** O que a linha mostra na coluna de ações: os botões ou um dos formulários em linha. */
type Mode = "view" | "role" | "password" | "transfer";

export function UserRow({ user, isSelf }: { user: AdminUser; isSelf: boolean }) {
  const { showToast } = useToast();
  const { updateRole, resetPassword, transferContent, remove } = useAdminUserMutations();
  const [mode, setMode] = useState<Mode>("view");
  const [role, setRole] = useState(user.role);
  const [newPassword, setNewPassword] = useState("");
  const [transferTarget, setTransferTarget] = useState("");
  const candidatesQuery = useTransferCandidates(mode === "transfer");
  const candidates = (candidatesQuery.data ?? []).filter((candidate) => candidate.id !== user.id);

  const ownsContent = user._count.coursesCreated + user._count.learningPathsCreated > 0;

  const open = (next: Mode) => {
    setRole(user.role);
    setNewPassword("");
    setTransferTarget("");
    setMode(next);
  };
  const close = () => setMode("view");
  const fail = (fallback: string) => (err: unknown) => showToast(getErrorMessage(err, fallback), "error");

  const handleUpdateRole = () =>
    updateRole.mutate(
      { userId: user.id, role },
      {
        onSuccess: () => {
          showToast("Papel atualizado com sucesso!", "success");
          close();
        },
        onError: fail("Erro ao atualizar papel"),
      }
    );

  const handleResetPassword = () => {
    // Mesma regra da API (o campo fica na linha da tabela, então o erro vai para um aviso).
    const parsed = resetPasswordSchema.safeParse({ newPassword });
    if (!parsed.success) {
      showToast(parsed.error.issues[0].message, "error");
      return;
    }
    if (!confirm("Tem certeza que deseja resetar a senha deste usuário?")) return;
    resetPassword.mutate(
      { userId: user.id, newPassword },
      {
        onSuccess: () => {
          showToast("Senha resetada com sucesso!", "success");
          close();
        },
        onError: fail("Erro ao resetar senha"),
      }
    );
  };

  const handleTransfer = () => {
    const target = candidates.find((candidate) => candidate.id === transferTarget);
    if (!target) return;
    const { coursesCreated, learningPathsCreated } = user._count;
    if (
      !confirm(
        `Transferir ${coursesCreated} curso(s) e ${learningPathsCreated} trilha(s) de "${user.name}" para "${target.name}"?`
      )
    ) {
      return;
    }
    transferContent.mutate(
      { userId: user.id, targetUserId: target.id },
      {
        onSuccess: (result) => {
          showToast(
            `${result.coursesTransferred} curso(s) e ${result.learningPathsTransferred} trilha(s) transferidos.`,
            "success"
          );
          close();
        },
        onError: fail("Erro ao transferir conteúdo"),
      }
    );
  };

  const handleDelete = () => {
    if (!confirm(`Tem certeza que deseja deletar o usuário "${user.name}"? Esta ação não pode ser desfeita.`)) return;
    remove.mutate(user.id, {
      onSuccess: () => showToast("Usuário deletado com sucesso!", "success"),
      onError: fail("Erro ao deletar usuário"),
    });
  };

  return (
    <tr>
      <td>
        <div className="user-cell">
          {user.avatarUrl ? (
            <img src={user.avatarUrl} alt={user.name} className="avatar-small" />
          ) : (
            <div className="avatar-small">{user.name.substring(0, 1).toUpperCase()}</div>
          )}
          <strong>{user.name}</strong>
          {isSelf && <small className="muted"> (você)</small>}
        </div>
      </td>
      <td>{user.email}</td>
      <td>
        {mode === "role" ? (
          <select value={role} onChange={(e) => setRole(e.target.value)} aria-label={`Papel de ${user.name}`}>
            {optionsOf(ROLE_LABELS).map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        ) : (
          <span className={`badge role-${user.role.toLowerCase()}`}>{labelOf(ROLE_LABELS, user.role)}</span>
        )}
      </td>
      <td>{user._count.coursesCreated}</td>
      <td>{user._count.learningPathsCreated}</td>
      <td>{user._count.enrollments}</td>
      <td>{formatDate(user.createdAt)}</td>
      <td>
        <div className="action-buttons">
          {mode === "role" && (
            <>
              <button className="btn-primary-small" onClick={handleUpdateRole} disabled={updateRole.isPending}>
                Salvar
              </button>
              <CancelButton onClick={close} />
            </>
          )}

          {mode === "password" && (
            <>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={`Nova senha (mín. ${PASSWORD_MIN_LENGTH} caracteres)`}
                aria-label={`Nova senha de ${user.name}`}
                style={{ marginRight: "8px", padding: "4px 8px", width: "200px" }}
              />
              <button className="btn-primary-small" onClick={handleResetPassword} disabled={resetPassword.isPending}>
                Confirmar
              </button>
              <CancelButton onClick={close} />
            </>
          )}

          {mode === "transfer" && (
            <>
              <select
                value={transferTarget}
                onChange={(e) => setTransferTarget(e.target.value)}
                aria-label="Transferir para"
                style={{ marginRight: "8px" }}
              >
                <option value="">{candidatesQuery.isPending ? "Carregando..." : "Transferir para..."}</option>
                {candidates.map((candidate) => (
                  <option key={candidate.id} value={candidate.id}>
                    {candidate.name} ({labelOf(ROLE_LABELS, candidate.role)})
                  </option>
                ))}
              </select>
              <button
                className="btn-primary-small"
                onClick={handleTransfer}
                disabled={!transferTarget || transferContent.isPending}
              >
                Transferir
              </button>
              <CancelButton onClick={close} />
            </>
          )}

          {mode === "view" && (
            <>
              {!isSelf && (
                <button className="btn-secondary-small" onClick={() => open("role")}>
                  Editar Papel
                </button>
              )}
              {ownsContent && (
                <button
                  className="btn-secondary-small"
                  onClick={() => open("transfer")}
                  title="Transferir cursos e trilhas para outro instrutor"
                >
                  Transferir Conteúdo
                </button>
              )}
              {user.role !== "ADMIN" && (
                <>
                  <button className="btn-secondary-small" onClick={() => open("password")}>
                    Resetar Senha
                  </button>
                  <button
                    className="btn-danger-small"
                    onClick={handleDelete}
                    disabled={ownsContent || remove.isPending}
                    title={ownsContent ? "Transfira os cursos e trilhas deste usuário antes de excluí-lo" : undefined}
                  >
                    Deletar
                  </button>
                </>
              )}
            </>
          )}
        </div>
      </td>
    </tr>
  );
}

function CancelButton({ onClick }: { onClick: () => void }) {
  return (
    <button className="btn-secondary-small" onClick={onClick}>
      Cancelar
    </button>
  );
}
