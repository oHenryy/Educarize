import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, getErrorStatus } from "./client";
import { queryKeys } from "./queryClient";
import type { CoursesPage, LearningPath, LearningPathCourse, LearningPathEnrollment, LearningPathProgress } from "../types";

export type PathInput = {
  title: string;
  description?: string | null;
  coverImageUrl?: string | null;
  difficulty?: string | null;
  estimatedHours?: number | null;
  status?: string;
};

/** Trilhas publicadas ("all") ou aquelas em que o usuário está matriculado ("my"). */
export function useLearningPaths(scope: "all" | "my") {
  return useQuery({
    queryKey: queryKeys.paths({ scope }),
    queryFn: async (): Promise<LearningPath[]> => {
      if (scope === "all") return (await api.get<LearningPath[]>("/learning-paths")).data;
      // "/my" devolve as matrículas, cada uma com a trilha dentro.
      const { data } = await api.get<LearningPathEnrollment[]>("/learning-paths/my");
      return data.flatMap((enrollment) => (enrollment.learningPath ? [enrollment.learningPath] : []));
    },
  });
}

/** Trilhas criadas pelo instrutor (inclusive rascunhos). */
export function useInstructorPaths(instructorId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.paths({ instructorId: instructorId ?? "" }),
    queryFn: async () => (await api.get<LearningPath[]>("/learning-paths", { params: { instructorId } })).data,
    enabled: !!instructorId,
  });
}

export function useLearningPath(pathId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: queryKeys.path(pathId ?? ""),
    queryFn: async () => (await api.get<LearningPath>(`/learning-paths/${pathId}`)).data,
    enabled: enabled && !!pathId,
  });
}

/** Progresso do usuário na trilha, ou null se ele não está matriculado. */
export function usePathProgress(pathId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.pathProgress(pathId ?? ""),
    queryFn: async () => {
      try {
        return (await api.get<LearningPathProgress>(`/learning-paths/${pathId}/progress`)).data;
      } catch (err) {
        if (getErrorStatus(err) === 404) return null;
        throw err;
      }
    },
    enabled: enabled && !!pathId,
  });
}

export function useEnrollInPath(pathId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.post(`/learning-paths/${pathId}/enroll`),
    // Progresso, número de alunos e a aba "Minhas Trilhas" mudam.
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.path(pathId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.pathLists }),
      ]),
  });
}

export function useSavePath() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...input }: PathInput & { id?: string }) =>
      id
        ? (await api.put<LearningPath>(`/learning-paths/${id}`, input)).data
        : (await api.post<LearningPath>("/learning-paths", input)).data,
    onSuccess: (saved) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.path(saved.id) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.pathLists }),
      ]),
  });
}

export function useDeletePath() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (pathId: string) => api.delete(`/learning-paths/${pathId}`),
    onSuccess: (_res, pathId) => {
      queryClient.removeQueries({ queryKey: queryKeys.path(pathId) });
      return queryClient.invalidateQueries({ queryKey: queryKeys.pathLists });
    },
  });
}

/** Cursos publicados (de qualquer instrutor) que podem entrar numa trilha: até 50, conforme a busca. */
export function usePublishedCourses(search: string, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.publishedCourses(search),
    queryFn: async () =>
      (
        await api.get<CoursesPage>("/courses", {
          params: { status: "PUBLISHED", limit: 50, search: search || undefined },
        })
      ).data.courses,
    enabled,
  });
}

/** Adicionar, remover e reordenar os cursos de uma trilha. */
export function usePathCourseMutations(pathId: string) {
  const queryClient = useQueryClient();
  const pathKey = queryKeys.path(pathId);
  // A contagem de cursos aparece nas listas de trilhas.
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: pathKey }),
      queryClient.invalidateQueries({ queryKey: queryKeys.pathLists }),
    ]);

  return {
    add: useMutation({
      mutationFn: (input: { courseId: string; order?: number; isRequired: boolean }) =>
        api.post(`/learning-paths/${pathId}/courses`, input),
      onSuccess: refresh,
    }),
    remove: useMutation({
      mutationFn: (courseId: string) => api.delete(`/learning-paths/${pathId}/courses/${courseId}`),
      onSuccess: refresh,
    }),
    /** Reordenação otimista: a lista muda na hora e volta ao estado anterior se a API recusar. */
    reorder: useMutation({
      mutationFn: (reordered: LearningPathCourse[]) =>
        api.put(`/learning-paths/${pathId}/courses/reorder`, { courseIds: reordered.map((pc) => pc.courseId) }),
      onMutate: async (reordered) => {
        await queryClient.cancelQueries({ queryKey: pathKey });
        const previous = queryClient.getQueryData<LearningPath>(pathKey);
        if (previous) {
          queryClient.setQueryData<LearningPath>(pathKey, {
            ...previous,
            courses: reordered.map((pc, index) => ({ ...pc, order: index })),
          });
        }
        return { previous };
      },
      onError: (_err, _input, context) => {
        if (context?.previous) queryClient.setQueryData(pathKey, context.previous);
      },
      onSettled: refresh,
    }),
  };
}
