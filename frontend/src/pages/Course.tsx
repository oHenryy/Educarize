import { useCallback, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { api, getErrorMessage } from "../api/client";
import {
  useCourse,
  useCourseProgress,
  useEnroll,
  useIsFavorite,
  useMyEnrollments,
  useRefreshCompletion,
  useToggleFavorite,
  type CourseDetails,
} from "../api/courseQueries";
import { useAuth } from "../context/useAuth";
import { useToast } from "../context/useToast";
import type { CourseProgress, Lesson } from "../types";
import QuizComponent from "../components/course/Quiz";
import CourseReviews from "../components/course/CourseReviews";
import CourseTags from "../components/course/CourseTags";
import LessonAttachments from "../components/course/LessonAttachments";
import LessonNotes from "../components/course/LessonNotes";
import LessonComments from "../components/course/LessonComments";
import LessonPlayer from "../components/course/LessonPlayer";
import CourseProgressPanel from "../components/course/CourseProgressPanel";
import CourseOutline from "../components/course/CourseOutline";
import { DIFFICULTY_LABELS, labelOf } from "../utils/labels";

/** Aula escolhida na barra lateral, ou a primeira do curso. */
function findLesson(course: CourseDetails | undefined, lessonId: string | null): Lesson | null {
  const lessons = course?.modules?.flatMap((mod) => mod.lessons ?? []) ?? [];
  return lessons.find((lesson) => lesson.id === lessonId) ?? lessons[0] ?? null;
}

/** Módulo cujo quiz deve aparecer: o aluno está na última aula e concluiu todas as aulas do módulo. */
function quizModuleFor(course: CourseDetails, lesson: Lesson | null, progress: CourseProgress | undefined) {
  if (!lesson || !progress) return null;
  const module = course.modules?.find((mod) => mod.lessons?.some((l) => l.id === lesson.id));
  if (!module?.quiz) return null;
  const lessons = module.lessons ?? [];
  const isLastLesson = lessons[lessons.length - 1]?.id === lesson.id;
  const allCompleted = lessons.every((l) => progress.lessons.some((p) => p.lessonId === l.id && p.completed));
  return isLastLesson && allCompleted ? module.id : null;
}

export default function CoursePage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);

  const courseQuery = useCourse(id);
  const course = courseQuery.data;
  const enrollments = useMyEnrollments(!!user);

  const isOwner = !!user && !!course && (user.role === "ADMIN" || course.instructor?.id === user.id);
  const enrolledAsStudent = !!enrollments.data?.some((e) => e.courseId === id);
  const isEnrolled = isOwner || enrolledAsStudent;
  // Aluno matriculado (inclui instrutores matriculados em cursos de outros instrutores).
  const isLearner = enrolledAsStudent && !isOwner;

  const { data: progress } = useCourseProgress(id, isLearner);
  const { data: isFavorite = false } = useIsFavorite(id, !!user && isEnrolled);
  const toggleFavorite = useToggleFavorite();
  const enroll = useEnroll();
  const refreshCompletion = useRefreshCompletion(id);

  const currentLesson = findLesson(course, selectedLessonId);
  const currentLessonCompleted = !!progress?.lessons.some((l) => l.lessonId === currentLesson?.id && l.completed);
  const quizModuleId = useMemo(
    () => (course && isEnrolled ? quizModuleFor(course, currentLesson, progress) : null),
    [course, currentLesson, isEnrolled, progress]
  );

  const toggleLessonComplete = useMutation({
    mutationFn: ({ lessonId, completed }: { lessonId: string; completed: boolean }) =>
      api.post(completed ? "/progress/incomplete" : "/progress/complete", { lessonId }),
    // O backend emite o certificado sozinho ao concluir a última aula: basta atualizar progresso e certificado.
    onSuccess: refreshCompletion,
    onError: (err) => showToast(getErrorMessage(err, "Erro ao atualizar progresso"), "error"),
  });

  const handleAutoCompleted = useCallback(() => {
    showToast("✓ Aula concluída: você assistiu ao vídeo.", "success");
    refreshCompletion();
  }, [refreshCompletion, showToast]);

  const handleEnroll = () =>
    enroll.mutate(id ?? "", {
      onSuccess: () => showToast("Matriculado com sucesso!", "success"),
      onError: (err) => showToast(getErrorMessage(err, "Erro ao se matricular"), "error"),
    });

  const handleToggleFavorite = () =>
    toggleFavorite.mutate({ courseId: id ?? "", isFavorite }, {
      onError: (err) => showToast(getErrorMessage(err, "Erro ao favoritar curso"), "error"),
    });

  if (courseQuery.isPending || (!!user && enrollments.isPending)) {
    return <div className="loading">Carregando curso...</div>;
  }
  if (courseQuery.isError || !course || !id) {
    return (
      <div className="course-enroll-prompt">
        <div className="enroll-card">
          <h2>Não foi possível carregar o curso</h2>
          <p className="muted">
            {courseQuery.isError
              ? getErrorMessage(courseQuery.error, "Erro ao carregar curso")
              : "Curso não encontrado ou indisponível."}
          </p>
          <button className="btn-secondary" onClick={() => navigate("/catalog")}>
            Voltar ao catálogo
          </button>
        </div>
      </div>
    );
  }

  if (!isEnrolled) {
    return (
      <div className="course-enroll-prompt">
        <div className="enroll-card">
          <h2>{course.title}</h2>
          <p>{course.description}</p>
          <div className="course-info">
            <span>Dificuldade: {labelOf(DIFFICULTY_LABELS, course.difficulty)}</span>
            <span>Carga horária: {course.durationHours}h</span>
            {course.category && <span>Categoria: {course.category.name}</span>}
          </div>
          <button onClick={handleEnroll} className="btn-primary" disabled={enroll.isPending}>
            Matricular-se neste curso
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="course-page">
      <div className="player">
        <div className="player-header">
          <h2>{currentLesson?.title ?? course.title}</h2>
          {isOwner && (
            <button onClick={() => navigate(`/instructor/courses/${id}/students`)} className="btn-secondary">
              Ver Alunos
            </button>
          )}
        </div>
        {currentLesson ? (
          <>
            <LessonPlayer lesson={currentLesson} tracking={isLearner} onAutoCompleted={handleAutoCompleted} />
            {currentLesson.description && (
              <div className="lesson-description">
                <h3>Descrição</h3>
                <p>{currentLesson.description}</p>
              </div>
            )}
            <LessonAttachments key={`attachments-${currentLesson.id}`} lessonId={currentLesson.id} canEdit={isOwner} />
            {isLearner && (
              <div className="lesson-actions">
                <button
                  onClick={() =>
                    toggleLessonComplete.mutate({ lessonId: currentLesson.id, completed: currentLessonCompleted })
                  }
                  className={`btn-${currentLessonCompleted ? "success" : "primary"}`}
                  disabled={toggleLessonComplete.isPending}
                >
                  {currentLessonCompleted ? "✓ Aula Concluída" : "Marcar como Concluída"}
                </button>
              </div>
            )}
            {quizModuleId && (
              <div className="quiz-section">
                <QuizComponent
                  key={quizModuleId}
                  moduleId={quizModuleId}
                  // A aprovação pode ter sido o último requisito do certificado.
                  onComplete={(attempt) => (attempt.passed ? refreshCompletion() : undefined)}
                />
              </div>
            )}
            <LessonNotes key={`notes-${currentLesson.id}`} lessonId={currentLesson.id} />
            <LessonComments key={currentLesson.id} lessonId={currentLesson.id} />
          </>
        ) : (
          <div className="video-placeholder">
            <p>Selecione uma aula na barra lateral</p>
          </div>
        )}
      </div>
      <aside className="sidebar">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
          <h3 style={{ margin: 0 }}>{course.title}</h3>
          <button
            onClick={handleToggleFavorite}
            className={`btn-icon ${isFavorite ? "favorited" : ""}`}
            title={isFavorite ? "Remover dos favoritos" : "Adicionar aos favoritos"}
            style={{ fontSize: "1.5em", padding: "0.25rem 0.5rem" }}
            disabled={toggleFavorite.isPending}
          >
            {isFavorite ? "❤️" : "🤍"}
          </button>
        </div>
        <p className="muted">{course.description}</p>
        <div className="course-info-sidebar">
          <div className="info-item">
            <strong>Dificuldade:</strong> {labelOf(DIFFICULTY_LABELS, course.difficulty)}
          </div>
          <div className="info-item">
            <strong>Carga horária:</strong> {course.durationHours}h
          </div>
          {course.category && (
            <div className="info-item">
              <strong>Categoria:</strong> {course.category.name}
            </div>
          )}
          {isLearner && <CourseProgressPanel courseId={id} courseTitle={course.title} />}
        </div>
        <CourseOutline
          modules={course.modules ?? []}
          progress={progress}
          currentLessonId={currentLesson?.id}
          onSelectLesson={setSelectedLessonId}
        />
        <CourseTags courseId={id} canEdit={isOwner} />
      </aside>
      <div className="reviews-section" style={{ marginTop: "2rem", padding: "1rem", maxWidth: "1200px", margin: "2rem auto" }}>
        <CourseReviews courseId={id} />
      </div>
    </div>
  );
}
