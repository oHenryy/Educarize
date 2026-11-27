import { useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { API_URL, api } from "../../api/client";
import { queryKeys } from "../../api/queryClient";
import VideoPlayer, { type VideoProgressReport } from "../VideoPlayer";
import type { Lesson } from "../../types";
import { resumePosition } from "../../utils/video";

type LessonPlayerProps = {
  lesson: Lesson;
  /** Aluno matriculado: retoma de onde parou e registra o tempo assistido. Donos só assistem. */
  tracking: boolean;
  /** A aula foi concluída automaticamente (90% assistido). */
  onAutoCompleted: (lessonId: string) => void;
};

type ResumeData = { lastPositionSeconds: number; videoDurationSeconds: number | null } | null;

export default function LessonPlayer({ lesson, tracking, onAutoCompleted }: LessonPlayerProps) {
  // Sempre busca a posição atual ao abrir a aula (nada de cache: o aluno pode ter assistido em outra aba).
  const resume = useQuery({
    queryKey: queryKeys.lessonResume(lesson.id),
    queryFn: async () => {
      const data = (await api.get<ResumeData>(`/progress/lesson/${lesson.id}`)).data;
      return resumePosition(data?.lastPositionSeconds, data?.videoDurationSeconds);
    },
    enabled: tracking,
    staleTime: 0,
    gcTime: 0,
    retry: false,
  });

  const handleProgress = useCallback(
    (report: VideoProgressReport) => {
      const { final, ...data } = report;
      const body = { lessonId: lesson.id, ...data };
      const onResult = (result: { autoCompleted?: boolean } | null) => {
        if (result?.autoCompleted) onAutoCompleted(lesson.id);
      };
      if (final) {
        // A página pode estar fechando: keepalive garante que o envio termine.
        fetch(`${API_URL}/progress/video`, {
          method: "POST",
          credentials: "include",
          keepalive: true,
          headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
          body: JSON.stringify(body),
        })
          .then((res) => (res.ok ? res.json() : null))
          .then(onResult)
          .catch(() => undefined);
        return;
      }
      api
        .post<{ autoCompleted?: boolean }>("/progress/video", body)
        .then((res) => onResult(res.data))
        .catch((err) => console.warn("Erro ao registrar progresso do vídeo:", err));
    },
    [lesson.id, onAutoCompleted]
  );

  if (!tracking) return <VideoPlayer key={lesson.id} videoUrl={lesson.videoUrl} />;

  // O player só é montado com a posição inicial definida (sem posição, começa do início).
  if (resume.isPending) {
    return (
      <div className="video-placeholder">
        <p>Carregando vídeo...</p>
      </div>
    );
  }

  return <VideoPlayer key={lesson.id} videoUrl={lesson.videoUrl} startAt={resume.data ?? 0} onProgress={handleProgress} />;
}
