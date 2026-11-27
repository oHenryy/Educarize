/**
 * Regras de validação compartilhadas entre a API e os formulários do frontend (importado lá como
 * "@shared/content"). Este arquivo só pode depender do zod: nada de Prisma, Express ou código do servidor.
 */
import { z } from "zod";

// ---------- blocos reutilizáveis ----------
export const id = z.string({ required_error: "ID é obrigatório" }).trim().min(1, "ID é obrigatório").max(64, "ID inválido");

export const text = (label: string, max: number, gender: "m" | "f" = "m") =>
  z
    .string({
      required_error: `${label} é ${gender === "f" ? "obrigatória" : "obrigatório"}`,
      invalid_type_error: `${label} deve ser texto`,
    })
    .trim()
    .min(1, `${label} é ${gender === "f" ? "obrigatória" : "obrigatório"}`)
    .max(max, `${label} deve ter no máximo ${max} caracteres`);

export const optionalText = (label: string, max: number) =>
  z
    .string({ invalid_type_error: `${label} deve ser texto` })
    .max(max, `${label} deve ter no máximo ${max} caracteres`)
    .nullish();

/** URL opcional: aceita vazio (para limpar o campo); a checagem de protocolo fica no service. */
export const optionalUrl = (label: string) =>
  z
    .string({ invalid_type_error: `${label} deve ser texto` })
    .trim()
    .max(2048, `${label} deve ter no máximo 2048 caracteres`)
    .nullish();

export const intRange = (label: string, min: number, max: number) =>
  z
    .number({ invalid_type_error: `${label} deve ser um número` })
    .int(`${label} deve ser um número inteiro`)
    .min(min, `${label} deve ser no mínimo ${min}`)
    .max(max, `${label} deve ser no máximo ${max}`);

export const difficulty = z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"], {
  errorMap: () => ({ message: "Dificuldade inválida. Use: BEGINNER, INTERMEDIATE ou ADVANCED" }),
});

export const courseStatus = z.enum(["DRAFT", "PUBLISHED", "ARCHIVED", "SUSPENDED"], {
  errorMap: () => ({ message: "Status inválido. Use: DRAFT, PUBLISHED, ARCHIVED ou SUSPENDED" }),
});

export const pathStatus = z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"], {
  errorMap: () => ({ message: "Status inválido. Use: DRAFT, PUBLISHED ou ARCHIVED" }),
});

// ---------- curso ----------
export const courseFields = {
  title: text("Título", 200),
  description: optionalText("Descrição", 5000),
  coverImageUrl: optionalUrl("URL da capa"),
  durationHours: intRange("Carga horária", 0, 10000).optional(),
  difficulty: difficulty.optional(),
  categoryId: z.string().max(64).nullish(),
  requireQuizzesForCertificate: z.boolean().optional(),
};

// ---------- trilha de aprendizado ----------
export const learningPathFields = {
  title: text("Título", 200),
  description: optionalText("Descrição", 5000),
  coverImageUrl: optionalUrl("URL da capa"),
  difficulty: difficulty.nullish(),
  estimatedHours: intRange("Horas estimadas", 0, 100000).nullish(),
  status: pathStatus.optional(),
};

// ---------- conteúdo do curso ----------
export const moduleFields = {
  title: text("Título", 200),
  description: optionalText("Descrição", 2000),
};

export const lessonFields = {
  title: text("Título", 200),
  description: optionalText("Descrição", 5000),
  videoUrl: optionalUrl("Link do vídeo"),
  durationMinutes: intRange("Duração", 0, 100000).optional(),
};

export const quizFields = {
  title: text("Título", 200),
  description: optionalText("Descrição", 2000),
  passingScore: intRange("Nota mínima", 0, 100).optional(),
  maxAttempts: intRange("Limite de tentativas", 1, 100).nullish(),
  shuffleQuestions: z.boolean().optional(),
  shuffleOptions: z.boolean().optional(),
};

export const questionFields = {
  question: text("Pergunta", 1000, "f"),
  options: z
    .array(text("Opção", 500, "f"), { invalid_type_error: "options deve ser um array" })
    .min(2, "options deve ser um array com pelo menos 2 opções")
    .max(10, "No máximo 10 opções"),
  correctAnswer: z.number({ required_error: "correctAnswer é obrigatório" }).int("Resposta correta inválida"),
  explanation: optionalText("Explicação", 2000),
  order: intRange("Ordem", 0, 10000).optional(),
};

/** Ordem de exibição (usada pela API; os formulários calculam a posição sozinhos). */
export const order = intRange("Ordem", 0, 10000).optional();

// ---------- categoria ----------
export const categoryFields = {
  name: text("Nome", 80),
  description: optionalText("Descrição", 500),
};
