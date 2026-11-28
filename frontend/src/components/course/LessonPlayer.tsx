import { useCallback } from "react";
import { reportVideoProgress, useLessonResume } from "../../api/lessonQueries";
import VideoPlayer, { type VideoProgressReport } from "../VideoPlayer";
import type { Lesson } from "../../types";

type LessonPlayerProps = {
  lesson: Lesson;
  /** Aluno matriculado: retoma de onde parou e registra o tempo assistido. Donos só assistem. */
  tracking: boolean;
  /** A aula foi concluída automaticamente (90% assistido). */
  onAutoCompleted: (lessonId: string) => void;
};

export default function LessonPlayer({ lesson, tracking, onAutoCompleted }: LessonPlayerProps) {
  const resume = useLessonResume(lesson.id, tracking);

  const handleProgress = useCallback(
    ({ final, ...data }: VideoProgressReport) => {
      reportVideoProgress({ lessonId: lesson.id, ...data }, final)
        .then((autoCompleted) => {
          if (autoCompleted) onAutoCompleted(lesson.id);
        })
        // O envio final acontece com a página saindo: uma falha ali não tem a quem avisar.
        .catch((err) => {
          if (!final) console.warn("Erro ao registrar progresso do vídeo:", err);
        });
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
