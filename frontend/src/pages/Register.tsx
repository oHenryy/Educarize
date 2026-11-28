import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useNavigate } from "react-router-dom";
import { PASSWORD_MIN_LENGTH, registerFields } from "@shared/account";
import { useRegister } from "../api/accountQueries";
import { getErrorMessage } from "../api/client";
import { TextField } from "../components/forms/TextField";
import { ROLE_LABELS } from "../utils/labels";

/** Papéis que a própria pessoa pode escolher (administradores são definidos por outro administrador). */
const SIGNUP_ROLES = ["STUDENT", "INSTRUCTOR"] as const;

const schema = z.object({ ...registerFields, role: z.enum(SIGNUP_ROLES) });
type FormInput = z.input<typeof schema>;
type FormOutput = z.output<typeof schema>;

export default function RegisterPage() {
  const navigate = useNavigate();
  const signUp = useRegister();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", password: "", role: "STUDENT" },
  });

  const onSubmit = (values: FormOutput) =>
    signUp.mutate(values, { onSuccess: () => navigate("/catalog", { replace: true }) });

  return (
    <div className="auth-card">
      <h1>Criar conta</h1>
      <p className="muted">Cadastre-se como aluno ou instrutor para começar a usar a plataforma.</p>

      <form onSubmit={handleSubmit(onSubmit)} className="form" noValidate>
        <TextField
          id="name"
          label="Nome"
          autoComplete="name"
          placeholder="Seu nome"
          registration={register("name")}
          error={errors.name}
        />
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
          autoComplete="new-password"
          placeholder={`Mínimo de ${PASSWORD_MIN_LENGTH} caracteres`}
          registration={register("password")}
          error={errors.password}
        />

        <div className="form-group">
          <label htmlFor="role">Papel</label>
          <select id="role" {...register("role")}>
            {SIGNUP_ROLES.map((role) => (
              <option key={role} value={role}>
                {ROLE_LABELS[role]}
              </option>
            ))}
          </select>
        </div>

        {signUp.isError && <div className="error">{getErrorMessage(signUp.error, "Falha ao registrar")}</div>}

        <button type="submit" disabled={signUp.isPending}>
          {signUp.isPending ? "Criando..." : "Criar conta"}
        </button>
      </form>

      <p className="muted" style={{ marginTop: "12px" }}>
        Já tem conta? <Link to="/login">Entrar</Link>
      </p>
    </div>
  );
}
