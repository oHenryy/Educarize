import type { CourseModule } from "../../api/courseQueries";
import type { CourseProgress } from "../../types";

type CourseOutlineProps = {
  modules: CourseModule[];
  progress?: CourseProgress;
  currentLessonId?: string;
  onSelectLesson: (lessonId: string) => void;
};

/** Módulos e aulas do curso na barra lateral, com as aulas concluídas marcadas. */
export default function CourseOutline({ modules, progress, currentLessonId, onSelectLesson }: CourseOutlineProps) {
  const completed = new Set(progress?.lessons.filter((l) => l.completed).map((l) => l.lessonId));

  return (
    <div className="module-list">
      {modules.map((mod) => (
        <div key={mod.id} className="module">
          <h4>{mod.title}</h4>
          <ul>
            {mod.lessons?.map((lesson) => {
              const isCompleted = completed.has(lesson.id);
              return (
                <li
                  key={lesson.id}
                  className={`${lesson.id === currentLessonId ? "active" : ""} ${isCompleted ? "completed" : ""}`}
                  onClick={() => onSelectLesson(lesson.id)}
                >
                  {isCompleted && <span className="check-icon">✓</span>}
                  {lesson.title}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
