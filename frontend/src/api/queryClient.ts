import { QueryClient } from "@tanstack/react-query";
import { getErrorStatus } from "./client";

/** Cache de dados da API (TanStack Query), compartilhado pelo app inteiro. */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Dados considerados atuais por 30 s: voltar a uma tela não refaz a busca na hora.
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      // Erros de permissão/validação não melhoram com nova tentativa; falhas de rede, sim (uma vez).
      retry: (failureCount, error) => {
        const status = getErrorStatus(error);
        return failureCount < 1 && (status === undefined || status >= 500);
      },
    },
  },
});

/** Chaves do cache num só lugar: quem altera dados invalida exatamente o que mudou. */
export const queryKeys = {
  /** Prefixo de todas as listas de cursos (invalidado quando um curso é criado, editado ou excluído). */
  courseLists: ["courses", "list"] as const,
  instructorCourses: (params: { page: number; instructorId?: string }) => ["courses", "list", "instructor", params] as const,
  /** Prefixo dos dados de todos os cursos abertos (detalhes, módulos, alunos, avaliações e tags). */
  anyCourse: ["course"] as const,
  course: (courseId: string) => ["course", courseId] as const,
  courseModules: (courseId: string) => ["course", courseId, "modules"] as const,
  courseStudents: (courseId: string) => ["course", courseId, "students"] as const,
  courseReviews: (courseId: string) => ["course", courseId, "reviews"] as const,
  courseTags: (courseId: string) => ["course", courseId, "tags"] as const,
  allTags: ["tags"] as const,
  myReviews: ["reviews", "my"] as const,
  /** Cursos publicados que podem entrar numa trilha (busca do formulário). */
  publishedCourses: (search: string) => ["courses", "list", "published", search] as const,

  /** Prefixo de todas as listas de trilhas. */
  pathLists: ["paths", "list"] as const,
  paths: (filter: { scope: "all" | "my" } | { instructorId: string }) => ["paths", "list", filter] as const,
  /** Prefixo dos dados de todas as trilhas abertas (detalhes e progresso). */
  anyPath: ["path"] as const,
  path: (pathId: string) => ["path", pathId] as const,
  pathProgress: (pathId: string) => ["path", pathId, "progress"] as const,

  lessonNotes: (lessonId: string) => ["notes", lessonId] as const,
  quizAttempts: (quizId: string) => ["quiz", quizId, "attempts"] as const,
  courseProgress: (courseId: string) => ["progress", "course", courseId] as const,
  lessonResume: (lessonId: string) => ["progress", "lesson", lessonId] as const,
  myEnrollments: ["enrollments", "my"] as const,
  myCertificates: ["certificates", "my"] as const,
  favorite: (courseId: string) => ["favorites", courseId] as const,
  lessonComments: (lessonId: string) => ["comments", lessonId] as const,
  lessonAttachments: (lessonId: string) => ["attachments", lessonId] as const,
  moduleQuiz: (moduleId: string) => ["quiz", "module", moduleId] as const,
};
