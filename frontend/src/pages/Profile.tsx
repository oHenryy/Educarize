import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { PASSWORD_MIN_LENGTH, changePasswordFields } from "@shared/account";
import { useChangePassword } from "../api/accountQueries";
import { getErrorMessage } from "../api/client";
import EmailPreferences from "../components/EmailPreferences";
import { TextField } from "../components/forms/TextField";
import { useAuth } from "../context/useAuth";
import { ROLE_LABELS, labelOf } from "../utils/labels";

const schema = z
  .object({ ...changePasswordFields, confirmPassword: z.string() })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: "As senhas não coincidem",
    path: ["confirmPassword"],
  });
type FormInput = z.input<typeof schema>;
type FormOutput = z.output<typeof schema>;

const EMPTY: FormInput = { currentPassword: "", newPassword: "", confirmPassword: "" };

export default function ProfilePage() {
  const { user } = useAuth();
  const change = useChangePassword();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormInput, unknown, FormOutput>({ resolver: zodResolver(schema), defaultValues: EMPTY });

  const onSubmit = ({ currentPassword, newPassword }: FormOutput) =>
    change.mutate({ currentPassword, newPassword }, { onSuccess: () => reset(EMPTY) });

  return (
    <div className="profile-page">
      <div className="profile-card">
        <h2>Meu Perfil</h2>

        <div className="profile-info">
          <div className="info-item">
            <strong>Nome:</strong> {user?.name}
          </div>
          <div className="info-item">
            <strong>Email:</strong> {user?.email}
          </div>
          <div className="info-item">
            <strong>Papel:</strong> {labelOf(ROLE_LABELS, user?.role)}
          </div>
        </div>

        <div className="change-password-section">
          <h3>Alterar Senha</h3>
          <form onSubmit={handleSubmit(onSubmit)} className="form" noValidate>
            <TextField
              id="currentPassword"
              label="Senha Atual"
              type="password"
              autoComplete="current-password"
              placeholder="Digite sua senha atual"
              registration={register("currentPassword")}
              error={errors.currentPassword}
            />
            <TextField
              id="newPassword"
              label="Nova Senha"
              type="password"
              autoComplete="new-password"
              placeholder={`Mínimo ${PASSWORD_MIN_LENGTH} caracteres`}
              registration={register("newPassword")}
              error={errors.newPassword}
            />
            <TextField
              id="confirmPassword"
              label="Confirmar Nova Senha"
              type="password"
              autoComplete="new-password"
              placeholder="Digite a nova senha novamente"
              registration={register("confirmPassword")}
              error={errors.confirmPassword}
            />
            {change.isError && <div className="error">{getErrorMessage(change.error, "Erro ao alterar senha")}</div>}
            {change.isSuccess && <div className="success-message">{change.data}</div>}
            <button type="submit" disabled={change.isPending} className="btn-primary">
              {change.isPending ? "Alterando..." : "Alterar Senha"}
            </button>
          </form>
        </div>

        <EmailPreferences />
      </div>
    </div>
  );
}
