import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import { queryKeys } from "./queryClient";
import type {
  Course,
  CourseProgress,
  CourseReview,
  CoursesPage,
  CourseTag,
  Favorite,
  Lesson,
  LessonComment,
  Module,
  MyEnrollment,
  Tag,
  User,
} from "../types";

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

/** Marca ou desmarca uma aula como concluída. Ao concluir a última aula, o backend emite o certificado sozinho. */
export function useToggleLessonComplete(courseId: string | undefined) {
  const refreshCompletion = useRefreshCompletion(courseId);
  return useMutation({
    mutationFn: ({ lessonId, completed }: { lessonId: string; completed: boolean }) =>
      api.post(completed ? "/progress/incomplete" : "/progress/complete", { lessonId }),
    onSuccess: refreshCompletion,
  });
}

// ---------- certificados ----------

export function useCertificateMutations(courseId: string) {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.myCertificates });

  const generate = useMutation({
    mutationFn: () => api.post<CertificateSummary>("/certificates/generate", { courseId }),
    onSuccess: refresh,
  });
  const remove = useMutation({
    mutationFn: (certificateId: string) => api.delete(`/certificates/${certificateId}`),
    onSuccess: refresh,
  });

  return { generate, remove };
}

/** O download exige a sessão: o PDF vem pela API e é salvo como arquivo pelo navegador. */
export async function downloadCertificate(certificateId: string, fileName: string) {
  const res = await api.get<Blob>(`/certificates/${certificateId}/download`, { responseType: "blob" });
  const url = URL.createObjectURL(res.data);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export type VerifiedCertificate = {
  valid: true;
  verificationCode: string;
  studentName: string;
  courseTitle: string;
  courseDurationHours: number;
  instructorName: string;
  issuedAt: string;
};

/** Verificação pública (sem login) pelo código impresso no certificado. */
export function useVerifyCertificate(code: string | undefined) {
  return useQuery({
    queryKey: queryKeys.certificateVerification(code ?? ""),
    queryFn: async () =>
      (await api.get<VerifiedCertificate>(`/certificates/verify/${encodeURIComponent(code ?? "")}`)).data,
    enabled: !!code,
  });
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

/** Favorita ou desfavorita um curso (`isFavorite` é o estado atual). */
export function useToggleFavorite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ courseId, isFavorite }: { courseId: string; isFavorite: boolean }) => {
      if (isFavorite) await api.delete(`/favorites/${courseId}`);
      else await api.post("/favorites", { courseId });
    },
    onSuccess: (_res, { courseId, isFavorite }) => {
      queryClient.setQueryData(queryKeys.favorite(courseId), !isFavorite);
      return queryClient.invalidateQueries({ queryKey: queryKeys.myFavorites });
    },
  });
}

export function useMyFavorites(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.myFavorites,
    queryFn: async () => (await api.get<Favorite[]>("/favorites")).data,
    enabled,
  });
}

export function useEnroll() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (courseId: string) => api.post("/enrollments", { courseId }),
    // Antes da matrícula a API não envia os links dos vídeos: o curso é buscado de novo.
    onSuccess: (_res, courseId) =>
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

// ---------- criação e edição (instrutor) ----------

/** Cria (sem `courseId`) ou atualiza um curso. Um curso novo sempre começa como rascunho. */
export function useSaveCourse(courseId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (values: Record<string, unknown>) => {
      if (courseId) return (await api.put<{ id: string }>(`/courses/${courseId}`, values)).data;
      return (await api.post<{ id: string }>("/courses", { ...values, status: undefined })).data;
    },
    onSuccess: (saved) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.course(saved.id) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.courseLists }),
      ]),
  });
}

// ---------- lista do instrutor e alunos ----------

/** Cursos do instrutor (admin vê todos, inclusive rascunhos), paginados. */
export function useInstructorCourses(page: number, instructorId: string | undefined) {
  const params = { page, instructorId };
  return useQuery({
    queryKey: queryKeys.instructorCourses(params),
    queryFn: async () => (await api.get<CoursesPage>("/courses", { params: { ...params, limit: 12 } })).data,
    // Ao trocar de página, a anterior continua na tela até a nova chegar.
    placeholderData: keepPreviousData,
  });
}

export type CourseStudent = { id: string; enrolledAt: string; user: User };

export function useCourseStudents(courseId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.courseStudents(courseId ?? ""),
    queryFn: async () => (await api.get<CourseStudent[]>(`/courses/${courseId}/students`)).data,
    enabled: !!courseId,
  });
}

// ---------- avaliações ----------

export type CourseReviewsData = { reviews: CourseReview[]; averageRating: number };

export function useCourseReviews(courseId: string) {
  return useQuery({
    queryKey: queryKeys.courseReviews(courseId),
    queryFn: async () => {
      const { data } = await api.get<Partial<CourseReviewsData>>(`/reviews/course/${courseId}`);
      return { reviews: data.reviews ?? [], averageRating: data.averageRating ?? 0 };
    },
  });
}

/** Avaliação do usuário neste curso (ou null). */
export function useMyCourseReview(courseId: string, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.myReviews,
    queryFn: async () => (await api.get<CourseReview[]>("/reviews/my")).data,
    select: (reviews) => reviews.find((review) => review.courseId === courseId) ?? null,
    enabled,
  });
}

export type ReviewInput = { rating: number; comment: string };

export function useReviewMutations(courseId: string) {
  const queryClient = useQueryClient();
  // A média aparece também nas listas de cursos.
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.courseReviews(courseId) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.myReviews }),
      queryClient.invalidateQueries({ queryKey: queryKeys.courseLists }),
    ]);
  return {
    save: useMutation({
      mutationFn: ({ id, ...input }: ReviewInput & { id?: string }) =>
        id ? api.put(`/reviews/${id}`, input) : api.post("/reviews", { courseId, ...input }),
      onSuccess: refresh,
    }),
    remove: useMutation({ mutationFn: (id: string) => api.delete(`/reviews/${id}`), onSuccess: refresh }),
  };
}

// ---------- tags ----------

export function useCourseTags(courseId: string) {
  return useQuery({
    queryKey: queryKeys.courseTags(courseId),
    queryFn: async () => (await api.get<CourseTag[]>(`/tags/courses/${courseId}`)).data,
  });
}

export function useAllTags(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.allTags,
    queryFn: async () => (await api.get<Tag[]>("/tags")).data,
    enabled,
  });
}

export function useTagMutations(courseId: string) {
  const queryClient = useQueryClient();
  // A contagem de cursos de cada tag também muda.
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.courseTags(courseId) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.allTags }),
    ]);
  return {
    add: useMutation({
      mutationFn: (tagName: string) => api.post(`/tags/courses/${courseId}`, { tagName }),
      onSuccess: refresh,
    }),
    remove: useMutation({
      mutationFn: (tagId: string) => api.delete(`/tags/courses/${courseId}/${tagId}`),
      onSuccess: refresh,
    }),
  };
}
