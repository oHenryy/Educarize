import { useResendVerification } from "../../api/accountQueries";
import { getErrorMessage } from "../../api/client";

/** Aviso para quem ainda não confirmou o e-mail, com opção de reenviar o link. */
export function EmailVerificationNotice() {
  const resend = useResendVerification();

  const status = resend.isSuccess
    ? resend.data
    : resend.isError
      ? getErrorMessage(resend.error, "Não foi possível reenviar o link agora.")
      : null;

  return (
    <div className="notice-bar" role="status">
      <span>{status ?? "Confirme seu e-mail pelo link que enviamos para a sua caixa de entrada."}</span>
      {!status && (
        <button type="button" onClick={() => resend.mutate()} disabled={resend.isPending}>
          {resend.isPending ? "Enviando..." : "Reenviar link"}
        </button>
      )}
    </div>
  );
}
