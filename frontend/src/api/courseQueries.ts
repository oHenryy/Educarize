import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import { queryKeys } from "./queryClient";
import type { Course, CourseProgress, Lesson, LessonComment, Module, MyEnrollment } from "../types";

export type CourseModule = Module & { lessons: Lesson[]; quiz?: { id: string } | null };
export type CourseDetails = Omit<Course, "modules"> & { modules: CourseModule[] };
export type CertificateSummary = { id: string; courseId: string; pdfUrl: string; verificationCode: string };

export function useCourse(courseId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.course(courseId ?? ""),
    queryFn: async () => (await api.get<CourseDetails>(`/courses/${courseId}`)).data,
    enabled: !!courseId,
  });
}

export function useMyEnrollments(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.myEnrollments,
    queryFn: async () => (await api.get<MyEnrollment[]>("/enrollments/my")).data,
    enabled,
  });
}

export function useCourseProgress(courseId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.courseProgress(courseId ?? ""),
    queryFn: async () => (await api.get<CourseProgress>(`/progress/course/${courseId}`)).data,
    enabled: enabled && !!courseId,
  });
}

/** Certificado do usuário neste curso (ou null). */
export function useCourseCertificate(courseId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.myCertificates,
    queryFn: async () => (await api.get<CertificateSummary[]>("/certificates/my")).data,
    select: (certificates) => certificates.find((cert) => cert.courseId === courseId) ?? null,
    enabled: enabled && !!courseId,
  });
}

/** Depois de concluir aulas ou ser aprovado num quiz: progresso e certificado podem ter mudado. */
export function useRefreshCompletion(courseId: string | undefined) {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.courseProgress(courseId ?? "") }),
      queryClient.invalidateQueries({ queryKey: queryKeys.myCertificates }),
    ]);
}

export function useIsFavorite(courseId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.favorite(courseId ?? ""),
    queryFn: async () => {
      try {
        return !!(await api.get<{ isFavorite: boolean }>(`/favorites/${courseId}/check`)).data.isFavorite;
      } catch {
        return false;
      }
    },
    enabled: enabled && !!courseId,
  });
}

export function useToggleFavorite(courseId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (isFavorite: boolean) => {
      if (isFavorite) await api.delete(`/favorites/${courseId}`);
      else await api.post("/favorites", { courseId });
      return !isFavorite;
    },
    onSuccess: (nowFavorite) => queryClient.setQueryData(queryKeys.favorite(courseId), nowFavorite),
  });
}

export function useEnroll(courseId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.post("/enrollments", { courseId }),
    // Antes da matrícula a API não envia os links dos vídeos: o curso é buscado de novo.
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.course(courseId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.myEnrollments }),
        queryClient.invalidateQueries({ queryKey: queryKeys.courseProgress(courseId) }),
      ]),
  });
}

// ---------- comentários da aula ----------

export function useLessonComments(lessonId: string) {
  return useQuery({
    queryKey: queryKeys.lessonComments(lessonId),
    queryFn: async () => (await api.get<LessonComment[]>(`/comments/lesson/${lessonId}`)).data,
  });
}

/** Criar, editar e apagar comentários; cada operação atualiza a lista da aula. */
export function useCommentMutations(lessonId: string) {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.lessonComments(lessonId) });
  return {
    create: useMutation({
      mutationFn: (input: { content: string; parentId?: string }) => api.post("/comments", { lessonId, ...input }),
      onSuccess: refresh,
    }),
    update: useMutation({
      mutationFn: ({ id, content }: { id: string; content: string }) => api.put(`/comments/${id}`, { content }),
      onSuccess: refresh,
    }),
    remove: useMutation({
      mutationFn: (id: string) => api.delete(`/comments/${id}`),
      onSuccess: refresh,
    }),
  };
}
