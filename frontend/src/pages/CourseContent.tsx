import { useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { getErrorMessage } from "../api/client";
import { useContentMutations, useCourseModules, type ContentModule, type LessonInput } from "../api/contentQueries";
import { useCourse } from "../api/courseQueries";
import { useAuth } from "../context/useAuth";
import { useToast } from "../context/useToast";
import type { Lesson } from "../types";
import SortableList from "../components/SortableList";
import ModuleForm from "../components/content/ModuleForm";
import LessonForm from "../components/content/LessonForm";
import QuizEditor from "../components/content/QuizEditor";

export default function CourseContentPage() {
  const { id = "" } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const canEditCourses = user?.role === "INSTRUCTOR" || user?.role === "ADMIN";
  const courseQuery = useCourse(canEditCourses ? id : undefined);
  const modulesQuery = useCourseModules(id, canEditCourses);
  const modules = modulesQuery.data ?? [];
  const content = useContentMutations(id);

  const [showModuleForm, setShowModuleForm] = useState(false);
  const [editingModuleId, setEditingModuleId] = useState<string | null>(null);
  // Módulo em que uma aula nova está sendo criada (formulário no topo da página).
  const [newLessonModuleId, setNewLessonModuleId] = useState<string | null>(null);
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [quizModuleId, setQuizModuleId] = useState<string | null>(null);

  const fail = (fallback: string) => (err: unknown) => showToast(getErrorMessage(err, fallback), "error");
  const isEditingInline = !!editingModuleId || !!editingLessonId;

  if (!canEditCourses) return <Navigate to="/catalog" replace />;
  if (courseQuery.data && courseQuery.data.instructor?.id !== user?.id && user?.role !== "ADMIN") {
    return <Navigate to="/instructor/courses" replace />;
  }
  if (courseQuery.isPending || modulesQuery.isPending) {
    return <div className="loading">Carregando conteúdo do curso...</div>;
  }
  const loadError = courseQuery.error ?? modulesQuery.error;
  if (loadError) {
    return (
      <div className="course-content-page">
        <div className="enroll-card">
          <h2>Não foi possível carregar o conteúdo</h2>
          <p className="muted">{getErrorMessage(loadError, "Erro ao carregar dados")}</p>
          <button className="btn-secondary" onClick={() => navigate("/instructor/courses")}>
            Voltar para Meus Cursos
          </button>
        </div>
      </div>
    );
  }

  const closeModuleForms = () => {
    setShowModuleForm(false);
    setEditingModuleId(null);
  };

  const deleteModule = (moduleId: string) => {
    if (!confirm("Tem certeza que deseja deletar este módulo? Todas as aulas serão deletadas.")) return;
    content.deleteModule.mutate(moduleId, { onError: fail("Erro ao deletar módulo") });
  };

  const deleteLesson = (lessonId: string) => {
    if (!confirm("Tem certeza que deseja deletar esta aula?")) return;
    content.deleteLesson.mutate(lessonId, { onError: fail("Erro ao deletar aula") });
  };

  const openQuiz = (moduleId: string) => {
    setQuizModuleId(moduleId);
    setNewLessonModuleId(null);
  };

  return (
    <div className="course-content-page">
      <div className="page-header">
        <div>
          <button onClick={() => navigate(-1)} className="btn-secondary">
            ← Voltar
          </button>
          <h2>Conteúdo do Curso</h2>
          <p className="muted">{courseQuery.data?.title}</p>
        </div>
        <button
          onClick={() => (showModuleForm || editingModuleId ? closeModuleForms() : setShowModuleForm(true))}
          className="btn-primary"
        >
          {showModuleForm || editingModuleId ? "Cancelar" : "+ Novo Módulo"}
        </button>
      </div>

      {showModuleForm && !editingModuleId && (
        <ModuleForm
          heading="Criar Módulo"
          submitLabel="Criar"
          onCancel={() => setShowModuleForm(false)}
          onSubmit={(values) =>
            content.createModule.mutateAsync(values).then(() => setShowModuleForm(false), fail("Erro ao criar módulo"))
          }
        />
      )}

      {newLessonModuleId && (
        <LessonForm
          heading="Adicionar Aula"
          submitLabel="Criar"
          onCancel={() => setNewLessonModuleId(null)}
          onSubmit={(values) =>
            content.createLesson.mutateAsync({ moduleId: newLessonModuleId, ...values }).then(() => {
              setNewLessonModuleId(null);
              showToast("Aula criada com sucesso!", "success");
            }, fail("Erro ao criar aula"))
          }
        />
      )}

      {quizModuleId && <QuizEditor key={quizModuleId} courseId={id} moduleId={quizModuleId} onClose={() => setQuizModuleId(null)} />}

      <div className="modules-list">
        {modules.length === 0 ? (
          <div className="empty-state">
            <p>Nenhum módulo criado ainda. Crie o primeiro módulo!</p>
          </div>
        ) : (
          <SortableList
            items={modules}
            getId={(module) => module.id}
            getLabel={(module) => module.title}
            onReorder={(reordered) => content.reorderModules.mutate(reordered, { onError: fail("Erro ao reordenar módulos") })}
            disabled={isEditingInline}
            itemClassName={() => "module-card"}
          >
            {(module, moduleHandle) =>
              editingModuleId === module.id ? (
                <ModuleForm
                  heading="Editar Módulo"
                  submitLabel="Salvar"
                  className="inline-form"
                  initial={module}
                  onCancel={closeModuleForms}
                  onSubmit={(values) =>
                    content.updateModule.mutateAsync({ id: module.id, ...values }).then(() => {
                      closeModuleForms();
                      showToast("Módulo atualizado com sucesso!", "success");
                    }, fail("Erro ao atualizar módulo"))
                  }
                />
              ) : (
                <>
                  <div className="module-header">
                    <div className="sortable-title">
                      {moduleHandle}
                      <div>
                        <h3>{module.title}</h3>
                        {module.description && <p className="muted">{module.description}</p>}
                      </div>
                    </div>
                    <div className="module-actions">
                      <button
                        onClick={() => {
                          setNewLessonModuleId(module.id);
                          setEditingLessonId(null);
                        }}
                        className="btn-secondary"
                      >
                        + Aula
                      </button>
                      <button onClick={() => openQuiz(module.id)} className="btn-secondary">
                        📝 Quiz
                      </button>
                      <button
                        onClick={() => {
                          setEditingModuleId(module.id);
                          setShowModuleForm(false);
                        }}
                        className="btn-secondary"
                      >
                        Editar
                      </button>
                      <button onClick={() => deleteModule(module.id)} className="btn-danger">
                        Deletar
                      </button>
                    </div>
                  </div>
                  <ModuleLessons
                    module={module}
                    editingLessonId={editingLessonId}
                    disabled={isEditingInline}
                    onReorder={(lessons) =>
                      content.reorderLessons.mutate({ moduleId: module.id, lessons }, { onError: fail("Erro ao reordenar aulas") })
                    }
                    onEdit={(lessonId) => {
                      setEditingLessonId(lessonId);
                      setNewLessonModuleId(null);
                    }}
                    onCancelEdit={() => setEditingLessonId(null)}
                    onSave={(lessonId, values) =>
                      content.updateLesson.mutateAsync({ id: lessonId, ...values }).then(() => {
                        setEditingLessonId(null);
                        showToast("Aula atualizada com sucesso!", "success");
                      }, fail("Erro ao atualizar aula"))
                    }
                    onDelete={deleteLesson}
                  />
                </>
              )
            }
          </SortableList>
        )}
      </div>
    </div>
  );
}

type ModuleLessonsProps = {
  module: ContentModule;
  editingLessonId: string | null;
  disabled: boolean;
  onReorder: (lessons: Lesson[]) => void;
  onEdit: (lessonId: string) => void;
  onCancelEdit: () => void;
  onSave: (lessonId: string, values: LessonInput) => Promise<unknown>;
  onDelete: (lessonId: string) => void;
};

/** Aulas de um módulo: reordenáveis, com edição no próprio lugar. */
function ModuleLessons({ module, editingLessonId, disabled, onReorder, onEdit, onCancelEdit, onSave, onDelete }: ModuleLessonsProps) {
  if (!module.lessons?.length) {
    return (
      <div className="lessons-list">
        <p className="muted">Nenhuma aula ainda</p>
      </div>
    );
  }

  return (
    <div className="lessons-list">
      <SortableList
        items={module.lessons}
        getId={(lesson) => lesson.id}
        getLabel={(lesson) => lesson.title}
        onReorder={onReorder}
        disabled={disabled}
        className="sortable-lessons"
        itemClassName={(lesson) => `lesson-item${editingLessonId === lesson.id ? " editing" : ""}`}
      >
        {(lesson, lessonHandle) =>
          editingLessonId === lesson.id ? (
            <LessonForm
              heading="Editar Aula"
              submitLabel="Salvar"
              className="inline-form lesson-form"
              compact
              initial={lesson}
              onCancel={onCancelEdit}
              onSubmit={(values) => onSave(lesson.id, values)}
            />
          ) : (
            <>
              {lessonHandle}
              <div className="lesson-info">
                <strong>{lesson.title}</strong>
                {lesson.description && <p className="muted">{lesson.description}</p>}
                <div className="lesson-meta">
                  {lesson.videoUrl && <span>📹 Vídeo</span>}
                  {!!lesson.durationMinutes && <span>{lesson.durationMinutes} min</span>}
                </div>
              </div>
              <div className="lesson-actions">
                <button onClick={() => onEdit(lesson.id)} className="btn-secondary">
                  Editar
                </button>
                <button onClick={() => onDelete(lesson.id)} className="btn-danger-small">
                  Deletar
                </button>
              </div>
            </>
          )
        }
      </SortableList>
    </div>
  );
}
