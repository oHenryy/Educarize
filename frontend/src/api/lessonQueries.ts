import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { API_URL, api } from "./client";
import { queryKeys } from "./queryClient";
import type { LessonAttachment, Note, Quiz, QuizAttempt } from "../types";
import { resumePosition } from "../utils/video";

// ---------- vídeo da aula ----------

type ResumeData = { lastPositionSeconds: number; videoDurationSeconds: number | null } | null;

/** Onde o aluno parou no vídeo (em segundos). Sempre atual: o aluno pode ter assistido em outra aba. */
export function useLessonResume(lessonId: string, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.lessonResume(lessonId),
    queryFn: async () => {
      const data = (await api.get<ResumeData>(`/progress/lesson/${lessonId}`)).data;
      return resumePosition(data?.lastPositionSeconds, data?.videoDurationSeconds);
    },
    enabled,
    staleTime: 0,
    gcTime: 0,
    retry: false,
  });
}

export type VideoProgressBody = {
  lessonId: string;
  positionSeconds: number;
  durationSeconds: number;
  watchedDeltaSeconds: number;
};

/**
 * Registra o tempo assistido. Devolve se a aula foi concluída automaticamente (90% assistido).
 * O envio final usa `keepalive`: a página pode estar fechando e o envio precisa terminar mesmo assim.
 */
export async function reportVideoProgress(body: VideoProgressBody, final: boolean): Promise<boolean> {
  if (final) {
    const res = await fetch(`${API_URL}/progress/video`, {
      method: "POST",
      credentials: "include",
      keepalive: true,
      headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
      body: JSON.stringify(body),
    });
    return res.ok ? !!(await res.json())?.autoCompleted : false;
  }
  return !!(await api.post<{ autoCompleted?: boolean }>("/progress/video", body)).data?.autoCompleted;
}

// ---------- anotações (pessoais, de quem tem acesso ao conteúdo do curso) ----------

export function useLessonNotes(lessonId: string) {
  return useQuery({
    queryKey: queryKeys.lessonNotes(lessonId),
    queryFn: async () => (await api.get<Note[]>(`/notes/lesson/${lessonId}`)).data,
  });
}

export function useNoteMutations(lessonId: string) {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.lessonNotes(lessonId) });
  return {
    save: useMutation({
      mutationFn: ({ id, content }: { id?: string; content: string }) =>
        id ? api.put(`/notes/${id}`, { content }) : api.post("/notes", { lessonId, content }),
      onSuccess: refresh,
    }),
    remove: useMutation({ mutationFn: (id: string) => api.delete(`/notes/${id}`), onSuccess: refresh }),
  };
}

// ---------- materiais de apoio ----------

/** Todos os materiais da aula; o filtro por categoria é feito na tela, sem nova busca. */
export function useLessonAttachments(lessonId: string) {
  return useQuery({
    queryKey: queryKeys.lessonAttachments(lessonId),
    queryFn: async () => (await api.get<LessonAttachment[]>(`/lessons/${lessonId}/attachments`)).data,
  });
}

export type AttachmentInput = Record<string, unknown>;

export function useAttachmentMutations(lessonId: string) {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.lessonAttachments(lessonId) });
  return {
    save: useMutation({
      mutationFn: ({ id, data }: { id?: string; data: AttachmentInput }) =>
        id ? api.put(`/lessons/attachments/${id}`, data) : api.post(`/lessons/${lessonId}/attachments`, data),
      onSuccess: refresh,
    }),
    remove: useMutation({ mutationFn: (id: string) => api.delete(`/lessons/attachments/${id}`), onSuccess: refresh }),
    /** Registra o download; o contador aparece atualizado na próxima busca. */
    registerDownload: useMutation({
      mutationFn: (id: string) => api.post(`/lessons/attachments/${id}/download`),
      onSuccess: refresh,
    }),
  };
}

// ---------- tentativas de quiz (aluno) ----------

export function useQuizAttempts(quizId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.quizAttempts(quizId ?? ""),
    queryFn: async () => (await api.get<QuizAttempt[]>(`/quizzes/${quizId}/attempts`)).data,
    enabled: !!quizId,
  });
}

export function useSubmitQuizAttempt(moduleId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ quizId, answers }: { quizId: string; answers: Record<string, number> }) =>
      (await api.post<QuizAttempt>("/quizzes/attempt", { quizId, answers })).data,
    onSuccess: (attempt, { quizId }) => {
      // O contador de tentativas muda na hora; aprovação e histórico vêm da nova busca.
      queryClient.setQueryData<Quiz | null>(queryKeys.moduleQuiz(moduleId), (quiz) =>
        quiz ? { ...quiz, attemptsUsed: attempt.attemptsUsed, attemptsRemaining: attempt.attemptsRemaining } : quiz
      );
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.moduleQuiz(moduleId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.quizAttempts(quizId) }),
      ]);
    },
  });
}
