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

/** Ações registradas no log de atividades (ActivityAction no backend). */
export const ACTIVITY_ACTION_LABELS = {
  COURSE_CREATED: "Curso criado",
  COURSE_UPDATED: "Curso atualizado",
  COURSE_DELETED: "Curso excluído",
  MODULE_CREATED: "Módulo criado",
  MODULE_UPDATED: "Módulo atualizado",
  MODULE_DELETED: "Módulo excluído",
  LESSON_CREATED: "Aula criada",
  LESSON_UPDATED: "Aula atualizada",
  LESSON_DELETED: "Aula excluída",
  QUIZ_CREATED: "Quiz criado",
  QUIZ_UPDATED: "Quiz atualizado",
  QUIZ_DELETED: "Quiz excluído",
  LEARNING_PATH_CREATED: "Trilha criada",
  LEARNING_PATH_UPDATED: "Trilha atualizada",
  LEARNING_PATH_DELETED: "Trilha excluída",
  LEARNING_PATH_ENROLLMENT_CREATED: "Matrícula em trilha",
  ENROLLMENT_CREATED: "Matrícula criada",
  ENROLLMENT_DELETED: "Matrícula cancelada",
  CERTIFICATE_GENERATED: "Certificado gerado",
  USER_CREATED: "Usuário criado",
  USER_UPDATED: "Usuário atualizado",
  USER_DELETED: "Usuário excluído",
} as const;

/** Tipos de recurso do log de atividades (ResourceType no backend). */
export const RESOURCE_TYPE_LABELS = {
  COURSE: "Curso",
  MODULE: "Módulo",
  LESSON: "Aula",
  QUIZ: "Quiz",
  LEARNING_PATH: "Trilha",
  LEARNING_PATH_ENROLLMENT: "Matrícula em trilha",
  ENROLLMENT: "Matrícula",
  CERTIFICATE: "Certificado",
  USER: "Usuário",
} as const;

/** Ícone de cada tipo de notificação (NotificationType no backend). */
export const NOTIFICATION_TYPE_ICONS = {
  INFO: "ℹ️",
  SUCCESS: "✅",
  WARNING: "⚠️",
  ERROR: "❌",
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
