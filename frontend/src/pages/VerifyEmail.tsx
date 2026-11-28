import { useEffect, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useVerifyEmail } from "../api/accountQueries";
import { getErrorMessage } from "../api/client";
import { useAuth } from "../context/useAuth";

export default function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const { user } = useAuth();
  const verify = useVerifyEmail();
  const { mutate } = verify;
  // Em StrictMode o efeito roda duas vezes; o token é de uso único, então só é enviado uma vez.
  const sent = useRef(false);

  useEffect(() => {
    if (!token || sent.current) return;
    sent.current = true;
    mutate(token);
  }, [token, mutate]);

  return (
    <div className="auth-card">
      <h1>Confirmação de e-mail</h1>
      {!token ? (
        <div className="error">O link de confirmação está incompleto.</div>
      ) : verify.isSuccess ? (
        <div className="success-message">E-mail confirmado com sucesso!</div>
      ) : verify.isError ? (
        <div className="error">{getErrorMessage(verify.error, "Não foi possível confirmar o e-mail")}</div>
      ) : (
        <p className="muted">Confirmando seu e-mail...</p>
      )}
      <p style={{ marginTop: "12px" }}>
        {user ? <Link to="/catalog">Ir para o catálogo</Link> : <Link to="/login">Ir para o login</Link>}
      </p>
    </div>
  );
}
