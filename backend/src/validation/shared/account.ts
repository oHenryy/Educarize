/**
 * Regras dos formulários de conta (cadastro, login, senhas), compartilhadas com o frontend como "@shared/account".
 * Como em ./content, este arquivo só pode depender do zod.
 */
import { z } from "zod";
import { text } from "./content";

export const PASSWORD_MIN_LENGTH = 6;
export const PASSWORD_MAX_LENGTH = 128;

/** Senha nova (cadastro, troca e redefinição). `label` é feminino: "A nova senha", "Senha"... */
export const newPassword = (label: string) =>
  z
    .string({ required_error: `${label} é obrigatória` })
    .min(PASSWORD_MIN_LENGTH, `${label} deve ter pelo menos ${PASSWORD_MIN_LENGTH} caracteres`)
    .max(PASSWORD_MAX_LENGTH, `${label} deve ter no máximo ${PASSWORD_MAX_LENGTH} caracteres`);

/** Senha já existente (login, senha atual): só não pode faltar. */
const existingPassword = (label: string) =>
  z
    .string({ required_error: `${label} é obrigatória` })
    .min(1, `${label} é obrigatória`)
    .max(PASSWORD_MAX_LENGTH, `${label} deve ter no máximo ${PASSWORD_MAX_LENGTH} caracteres`);

/** E-mail para identificar a conta (login, recuperação): o formato é conferido só no cadastro. */
const accountEmail = z.string({ required_error: "Email é obrigatório" }).trim().min(1, "Email é obrigatório").max(254);

export const registerFields = {
  name: text("Nome", 100),
  email: z
    .string({ required_error: "Email é obrigatório" })
    .trim()
    .toLowerCase()
    .min(1, "Email é obrigatório")
    .email("Email inválido")
    .max(254),
  password: newPassword("Senha"),
};

export const loginFields = { email: accountEmail, password: existingPassword("Senha") };

export const forgotPasswordFields = { email: accountEmail };

export const changePasswordFields = {
  currentPassword: existingPassword("Senha atual"),
  newPassword: newPassword("A nova senha"),
};

/** Redefinição pelo link do e-mail (o token vem da URL). */
export const resetPasswordFields = { newPassword: newPassword("A nova senha") };

/** Senha definida por um administrador para outro usuário. */
export const adminResetPasswordFields = { newPassword: newPassword("A senha") };
