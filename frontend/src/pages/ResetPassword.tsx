import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useSearchParams } from "react-router-dom";
import { PASSWORD_MIN_LENGTH, resetPasswordFields } from "@shared/account";
import { useResetPassword } from "../api/accountQueries";
import { getErrorMessage } from "../api/client";
import { TextField } from "../components/forms/TextField";

const schema = z
  .object({ ...resetPasswordFields, confirmation: z.string() })
  .refine((values) => values.newPassword === values.confirmation, {
    message: "As senhas não conferem",
    path: ["confirmation"],
  });
type FormInput = z.input<typeof schema>;
type FormOutput = z.output<typeof schema>;

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const reset = useResetPassword();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(schema),
    defaultValues: { newPassword: "", confirmation: "" },
  });

  if (!token) {
    return (
      <div className="auth-card">
        <h1>Link inválido</h1>
        <p className="muted">O link de redefinição está incompleto.</p>
        <Link to="/forgot-password">Solicitar um novo link</Link>
      </div>
    );
  }

  const serverError = reset.isError ? getErrorMessage(reset.error, "Não foi possível redefinir a senha") : null;

  return (
    <div className="auth-card">
      <h1>Criar nova senha</h1>

      {reset.isSuccess ? (
        <>
          <div className="success-message">Senha redefinida com sucesso.</div>
          <p style={{ marginTop: "12px" }}>
            <Link to="/login">Entrar com a nova senha</Link>
          </p>
        </>
      ) : (
        <form
          onSubmit={handleSubmit(({ newPassword }) => reset.mutate({ token, newPassword }))}
          className="form"
          noValidate
        >
          <TextField
            id="password"
            label="Nova senha"
            type="password"
            autoComplete="new-password"
            placeholder={`Mínimo de ${PASSWORD_MIN_LENGTH} caracteres`}
            registration={register("newPassword")}
            error={errors.newPassword}
          />
          <TextField
            id="confirmation"
            label="Confirme a nova senha"
            type="password"
            autoComplete="new-password"
            registration={register("confirmation")}
            error={errors.confirmation}
          />

          {serverError && (
            <div className="error">
              {serverError} {serverError.includes("expirado") && <Link to="/forgot-password">Solicitar novo link</Link>}
            </div>
          )}

          <button type="submit" disabled={reset.isPending}>
            {reset.isPending ? "Salvando..." : "Redefinir senha"}
          </button>
        </form>
      )}
    </div>
  );
}
