import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { loginFields } from "@shared/account";
import { useLogin } from "../api/accountQueries";
import { getErrorMessage } from "../api/client";
import { TextField } from "../components/forms/TextField";

const schema = z.object(loginFields);
type FormInput = z.input<typeof schema>;
type FormOutput = z.output<typeof schema>;

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const login = useLogin();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || "/catalog";

  const onSubmit = (values: FormOutput) => login.mutate(values, { onSuccess: () => navigate(from, { replace: true }) });

  return (
    <div className="auth-card">
      <h1>Bem-vindo ao Educarize</h1>
      <p className="muted">Faça login para acessar seus cursos, trilhas e mensagens.</p>

      <form onSubmit={handleSubmit(onSubmit)} className="form" noValidate>
        <TextField
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="email@exemplo.com"
          registration={register("email")}
          error={errors.email}
        />
        <TextField
          id="password"
          label="Senha"
          type="password"
          autoComplete="current-password"
          placeholder="********"
          registration={register("password")}
          error={errors.password}
        />

        {login.isError && <div className="error">{getErrorMessage(login.error, "Falha ao fazer login")}</div>}

        <button type="submit" disabled={login.isPending}>
          {login.isPending ? "Entrando..." : "Entrar"}
        </button>
      </form>

      <p className="muted" style={{ marginTop: "12px" }}>
        <Link to="/forgot-password">Esqueci minha senha</Link>
      </p>
      <p className="muted" style={{ marginTop: "4px" }}>
        Ainda não tem conta? <Link to="/register">Criar conta</Link>
      </p>
    </div>
  );
}
