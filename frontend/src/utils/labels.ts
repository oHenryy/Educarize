/**
 * Rótulos em português para os valores que a API envia em inglês (enums). Toda a interface usa
 * estes mapas: assim um valor nunca aparece cru ("INSTRUCTOR", "BEGINNER") e a tradução fica num só lugar.
 */

export const ROLE_LABELS = {
  STUDENT: "Aluno",
  INSTRUCTOR: "Instrutor",
  ADMIN: "Administrador",
} as const;

export const DIFFICULTY_LABELS = {
  BEGINNER: "Iniciante",
  INTERMEDIATE: "Intermediário",
  ADVANCED: "Avançado",
} as const;

/** Status de cursos e trilhas. */
export const STATUS_LABELS = {
  DRAFT: "Rascunho",
  PUBLISHED: "Publicado",
  ARCHIVED: "Arquivado",
  SUSPENDED: "Suspenso",
} as const;

export const FILE_TYPE_LABELS = {
  PDF: "PDF",
  ZIP: "ZIP",
  VIDEO: "Vídeo",
  LINK: "Link",
  DOCUMENT: "Documento",
  IMAGE: "Imagem",
  OTHER: "Outro",
} as const;

export const ATTACHMENT_CATEGORY_LABELS = {
  EXERCISE: "Exercício",
  REFERENCE: "Referência",
  TEMPLATE: "Template",
  SLIDES: "Apresentação",
  CODE: "Código",
  OTHER: "Outro",
} as const;

/**
 * Rótulo de um valor; valores desconhecidos (ex.: um novo enum ainda sem tradução) aparecem como vieram,
 * e valores vazios usam `fallback`.
 */
export function labelOf<M extends Record<string, string>>(
  labels: M,
  value: string | null | undefined,
  fallback = ""
): string {
  if (!value) return fallback;
  return (labels as Record<string, string>)[value] ?? value;
}

/** Opções de `<select>` na ordem dos mapas acima. */
export function optionsOf<M extends Record<string, string>>(labels: M): { value: keyof M & string; label: string }[] {
  return Object.entries(labels).map(([value, label]) => ({ value: value as keyof M & string, label }));
}
