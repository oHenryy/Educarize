import { QueryClient } from "@tanstack/react-query";
import { getErrorStatus } from "./client";
import type { ActivityLogParams } from "./adminQueries";
import type { AdvancedSearchParams, CatalogParams } from "./catalogQueries";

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
  catalogCourses: (params: CatalogParams) => ["courses", "list", "catalog", params] as const,
  advancedSearch: (params: AdvancedSearchParams) => ["courses", "list", "search", params] as const,
  searchSuggestions: (query: string) => ["search", "suggestions", query] as const,
  popularTags: ["tags", "popular"] as const,
  categories: ["categories"] as const,

  /** Prefixo de todas as listas de trilhas. */
  pathLists: ["paths", "list"] as const,
  paths: (filter: { scope: "all" | "my" } | { instructorId: string }) => ["paths", "list", filter] as const,
  /** Prefixo dos dados de todas as trilhas abertas (detalhes e progresso). */
  anyPath: ["path"] as const,
  path: (pathId: string) => ["path", pathId] as const,
  pathProgress: (pathId: string) => ["path", pathId, "progress"] as const,

  /** Prefixo de tudo da administração (estatísticas, usuários e logs). */
  admin: ["admin"] as const,
  adminStats: ["admin", "stats"] as const,
  adminUsers: (params: { page: number; search: string }) => ["admin", "users", params] as const,
  transferCandidates: ["admin", "transfer-candidates"] as const,
  activityLogs: (params: ActivityLogParams) => ["admin", "logs", params] as const,
  instructorStats: ["instructor", "stats"] as const,

  /** Prefixo de todas as listas de notificações (o sino e a página têm tamanhos diferentes). */
  notifications: ["notifications"] as const,
  notificationList: (params: { page: number; limit: number }) => ["notifications", "list", params] as const,
  /** Prefixo de tudo das mensagens (lista de conversas e histórico de cada uma). */
  messages: ["messages"] as const,
  conversations: ["messages", "conversations"] as const,
  conversation: (partnerId: string) => ["messages", "conversation", partnerId] as const,
  chatUsers: (search: string) => ["users", "chat", search] as const,
  /** Fora do prefixo "notifications", que só guarda listas de notificações. */
  emailPreferences: ["preferences", "email"] as const,

  lessonNotes: (lessonId: string) => ["notes", lessonId] as const,
  quizAttempts: (quizId: string) => ["quiz", quizId, "attempts"] as const,
  courseProgress: (courseId: string) => ["progress", "course", courseId] as const,
  lessonResume: (lessonId: string) => ["progress", "lesson", lessonId] as const,
  myEnrollments: ["enrollments", "my"] as const,
  myCertificates: ["certificates", "my"] as const,
  certificateVerification: (code: string) => ["certificates", "verify", code] as const,
  /** Prefixo de tudo sobre favoritos (lista e "este curso é favorito?"). */
  favorites: ["favorites"] as const,
  myFavorites: ["favorites", "list"] as const,
  favorite: (courseId: string) => ["favorites", "check", courseId] as const,
  lessonComments: (lessonId: string) => ["comments", lessonId] as const,
  lessonAttachments: (lessonId: string) => ["attachments", lessonId] as const,
  moduleQuiz: (moduleId: string) => ["quiz", "module", moduleId] as const,
};
