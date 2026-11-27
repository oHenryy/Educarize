import type { FieldError as HookFieldError } from "react-hook-form";

/** Mensagem de validação abaixo do campo (mesmas mensagens da API, via schemas compartilhados). */
export default function FieldError({ error }: { error?: HookFieldError }) {
  if (!error?.message) return null;
  return (
    <small className="field-error" role="alert">
      {error.message}
    </small>
  );
}
