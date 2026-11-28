import type { InputHTMLAttributes } from "react";
import type { FieldError as HookFieldError, UseFormRegisterReturn } from "react-hook-form";
import FieldError from "./FieldError";

type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
  id: string;
  label: string;
  registration: UseFormRegisterReturn;
  error?: HookFieldError;
};

/** Campo de texto com rótulo e mensagem de validação, ligado ao react-hook-form por `registration`. */
export function TextField({ id, label, registration, error, ...input }: TextFieldProps) {
  return (
    <div className="form-group">
      <label htmlFor={id}>{label}</label>
      <input id={id} {...input} {...registration} aria-invalid={!!error} />
      <FieldError error={error} />
    </div>
  );
}
