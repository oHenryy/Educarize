import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, getErrorStatus } from "./client";
import { queryKeys } from "./queryClient";
import type { Lesson, Module, Quiz } from "../types";
import { normalizeQuiz } from "../utils/quiz";

export type ContentModule = Module & { lessons: Lesson[]; quiz?: Pick<Quiz, "id"> | null };

export type ModuleInput = { title: string; description?: string | null };
export type LessonInput = { title: string; description?: string | null; videoUrl?: string | null; durationMinutes?: number };
export type QuizInput = {
  title: string;
  description?: string | null;
  passingScore?: number;
  maxAttempts?: number | null;
  shuffleQuestions?: boolean;
  shuffleOptions?: boolean;
};
export type QuestionInput = {
  question: string;
  options: string[];
  correctAnswer: number;
  explanation?: string | null;
  order?: number;
};

/** Ordem para um item novo: depois do último da lista. */
export const nextOrder = (items: { order?: number | null }[]) =>
  items.reduce((max, item) => Math.max(max, (item.order ?? 0) + 1), 0);

export function useCourseModules(courseId: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.courseModules(courseId),
    queryFn: async () => (await api.get<ContentModule[]>(`/modules/course/${courseId}`)).data,
    enabled: enabled && !!courseId,
  });
}

/**
 * Mutações do conteúdo do curso. Toda alteração atualiza a lista de módulos do editor e os dados do curso
 * usados pela página do aluno (prefixo ["course", id]).
 */
export function useContentMutations(courseId: string) {
  const queryClient = useQueryClient();
  const modulesKey = queryKeys.courseModules(courseId);
  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.course(courseId) });
  const modules = () => queryClient.getQueryData<ContentModule[]>(modulesKey) ?? [];

  /** Reordenação otimista: a lista muda na hora e volta ao estado anterior se a API recusar. */
  const optimistic = <T,>(apply: (current: ContentModule[], input: T) => ContentModule[]) => ({
    onMutate: async (input: T) => {
      await queryClient.cancelQueries({ queryKey: modulesKey });
      const previous = modules();
      queryClient.setQueryData(modulesKey, apply(previous, input));
      return { previous };
    },
    onError: (_err: unknown, _input: T, context?: { previous: ContentModule[] }) => {
      if (context) queryClient.setQueryData(modulesKey, context.previous);
    },
    onSettled: refresh,
  });

  return {
    createModule: useMutation({
      mutationFn: (input: ModuleInput) => api.post("/modules", { ...input, courseId, order: nextOrder(modules()) }),
      onSuccess: refresh,
    }),
    updateModule: useMutation({
      mutationFn: ({ id, ...input }: ModuleInput & { id: string }) => api.put(`/modules/${id}`, input),
      onSuccess: refresh,
    }),
    deleteModule: useMutation({ mutationFn: (id: string) => api.delete(`/modules/${id}`), onSuccess: refresh }),
    reorderModules: useMutation({
      mutationFn: (reordered: ContentModule[]) =>
        api.put("/modules/reorder", { courseId, moduleIds: reordered.map((module) => module.id) }),
      ...optimistic<ContentModule[]>((_current, reordered) => reordered),
    }),

    createLesson: useMutation({
      mutationFn: ({ moduleId, ...input }: LessonInput & { moduleId: string }) =>
        api.post("/lessons", {
          ...input,
          moduleId,
          order: nextOrder(modules().find((module) => module.id === moduleId)?.lessons ?? []),
        }),
      onSuccess: refresh,
    }),
    updateLesson: useMutation({
      mutationFn: ({ id, ...input }: LessonInput & { id: string }) => api.put(`/lessons/${id}`, input),
      onSuccess: refresh,
    }),
    deleteLesson: useMutation({ mutationFn: (id: string) => api.delete(`/lessons/${id}`), onSuccess: refresh }),
    reorderLessons: useMutation({
      mutationFn: ({ moduleId, lessons }: { moduleId: string; lessons: Lesson[] }) =>
        api.put("/lessons/reorder", { moduleId, lessonIds: lessons.map((lesson) => lesson.id) }),
      ...optimistic<{ moduleId: string; lessons: Lesson[] }>((current, { moduleId, lessons }) =>
        current.map((module) => (module.id === moduleId ? { ...module, lessons } : module))
      ),
    }),
  };
}

/** Quiz do módulo (null se o módulo ainda não tem quiz). */
export function useModuleQuiz(moduleId: string) {
  return useQuery({
    queryKey: queryKeys.moduleQuiz(moduleId),
    queryFn: async () => {
      try {
        return normalizeQuiz((await api.get<Quiz>(`/quizzes/module/${moduleId}`)).data);
      } catch (err) {
        if (getErrorStatus(err) === 404) return null;
        throw err;
      }
    },
  });
}

export function useQuizMutations(courseId: string, moduleId: string) {
  const queryClient = useQueryClient();
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.moduleQuiz(moduleId) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.course(courseId) }),
    ]);

  return {
    createQuiz: useMutation({
      mutationFn: (input: QuizInput) => api.post("/quizzes", { ...input, moduleId }),
      onSuccess: refresh,
    }),
    updateQuiz: useMutation({
      mutationFn: ({ id, ...input }: QuizInput & { id: string }) => api.put(`/quizzes/${id}`, input),
      onSuccess: refresh,
    }),
    deleteQuiz: useMutation({ mutationFn: (id: string) => api.delete(`/quizzes/${id}`), onSuccess: refresh }),
    createQuestion: useMutation({
      mutationFn: ({ quizId, ...input }: QuestionInput & { quizId: string }) =>
        api.post("/quizzes/questions", { ...input, quizId }),
      onSuccess: refresh,
    }),
    updateQuestion: useMutation({
      mutationFn: ({ id, ...input }: QuestionInput & { id: string }) => api.put(`/quizzes/questions/${id}`, input),
      onSuccess: refresh,
    }),
    deleteQuestion: useMutation({
      mutationFn: (id: string) => api.delete(`/quizzes/questions/${id}`),
      onSuccess: refresh,
    }),
  };
}
