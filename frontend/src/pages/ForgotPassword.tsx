import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link } from "react-router-dom";
import { forgotPasswordFields } from "@shared/account";
import { useForgotPassword } from "../api/accountQueries";
import { getErrorMessage } from "../api/client";
import { TextField } from "../components/forms/TextField";

const schema = z.object(forgotPasswordFields);
type FormInput = z.input<typeof schema>;
type FormOutput = z.output<typeof schema>;

export default function ForgotPasswordPage() {
  const request = useForgotPassword();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormInput, unknown, FormOutput>({ resolver: zodResolver(schema), defaultValues: { email: "" } });

  return (
    <div className="auth-card">
      <h1>Esqueci minha senha</h1>
      <p className="muted">Informe seu e-mail e enviaremos um link para criar uma nova senha.</p>

      {request.isSuccess ? (
        <div className="success-message">{request.data}</div>
      ) : (
        <form onSubmit={handleSubmit(({ email }) => request.mutate(email))} className="form" noValidate>
          <TextField
            id="email"
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="email@exemplo.com"
            registration={register("email")}
            error={errors.email}
          />

          {request.isError && (
            <div className="error">
              {getErrorMessage(request.error, "Não foi possível enviar o link agora. Tente novamente.")}
            </div>
          )}

          <button type="submit" disabled={request.isPending}>
            {request.isPending ? "Enviando..." : "Enviar link"}
          </button>
        </form>
      )}

      <p className="muted" style={{ marginTop: "12px" }}>
        <Link to="/login">Voltar para o login</Link>
      </p>
    </div>
  );
}
