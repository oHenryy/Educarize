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
  course: (courseId: string) => ["course", courseId] as const,
  courseModules: (courseId: string) => ["course", courseId, "modules"] as const,
  courseProgress: (courseId: string) => ["progress", "course", courseId] as const,
  lessonResume: (lessonId: string) => ["progress", "lesson", lessonId] as const,
  myEnrollments: ["enrollments", "my"] as const,
  myCertificates: ["certificates", "my"] as const,
  favorite: (courseId: string) => ["favorites", courseId] as const,
  lessonComments: (lessonId: string) => ["comments", lessonId] as const,
  lessonAttachments: (lessonId: string) => ["attachments", lessonId] as const,
  moduleQuiz: (moduleId: string) => ["quiz", "module", moduleId] as const,
};
