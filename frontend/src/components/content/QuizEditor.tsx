import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { quizFields } from "@shared/content";
import { getErrorMessage } from "../../api/client";
import { useModuleQuiz, useQuizMutations, type QuestionInput, type QuizInput } from "../../api/contentQueries";
import { useToast } from "../../context/useToast";
import type { Quiz, QuizQuestion } from "../../types";
import { parseOptions } from "../../utils/quiz";
import { optionalNumber } from "../../utils/quizForm";
import FieldError from "../forms/FieldError";
import QuestionForm from "./QuestionForm";

const quizSchema = z.object(quizFields);

type QuizEditorProps = { courseId: string; moduleId: string; onClose: () => void };

/** Cria ou edita o quiz de um módulo e suas questões. */
export default function QuizEditor({ courseId, moduleId, onClose }: QuizEditorProps) {
  const { showToast } = useToast();
  const quizQuery = useModuleQuiz(moduleId);
  const quiz = quizQuery.data ?? null;
  const mutations = useQuizMutations(courseId, moduleId);
  // Questão aberta no formulário: "new" para criar, a questão para editar, null com o formulário fechado.
  const [questionForm, setQuestionForm] = useState<QuizQuestion | "new" | null>(null);

  const fail = (fallback: string) => (err: unknown) => showToast(getErrorMessage(err, fallback), "error");

  const saveQuiz = async (values: QuizInput) => {
    if (quiz) {
      await mutations.updateQuiz.mutateAsync({ id: quiz.id, ...values }).then(() => {
        showToast("Quiz atualizado com sucesso!", "success");
        onClose();
      }, fail("Erro ao atualizar quiz"));
    } else {
      // Depois de criado, o editor continua aberto para adicionar as questões.
      await mutations.createQuiz
        .mutateAsync(values)
        .then(() => showToast("Quiz criado com sucesso! Agora adicione questões.", "success"), fail("Erro ao criar quiz"));
    }
  };

  const deleteQuiz = () => {
    if (!quiz || !confirm("Tem certeza que deseja deletar este quiz? Todas as questões serão deletadas.")) return;
    mutations.deleteQuiz.mutate(quiz.id, {
      onSuccess: () => {
        showToast("Quiz deletado com sucesso!", "success");
        onClose();
      },
      onError: fail("Erro ao deletar quiz"),
    });
  };

  const saveQuestion = async (values: QuestionInput) => {
    if (!quiz) return;
    const editing = questionForm !== "new" ? questionForm : null;
    const request = editing
      ? mutations.updateQuestion.mutateAsync({ id: editing.id, ...values })
      : mutations.createQuestion.mutateAsync({ quizId: quiz.id, ...values });
    await request.then(() => {
      showToast(editing ? "Questão atualizada com sucesso!" : "Questão criada com sucesso!", "success");
      setQuestionForm(null);
    }, fail(editing ? "Erro ao atualizar questão" : "Erro ao criar questão"));
  };

  const deleteQuestion = (questionId: string) => {
    if (!confirm("Tem certeza que deseja deletar esta questão?")) return;
    mutations.deleteQuestion.mutate(questionId, {
      onSuccess: () => showToast("Questão deletada com sucesso!", "success"),
      onError: fail("Erro ao deletar questão"),
    });
  };

  if (quizQuery.isPending) return <div className="form-card">Carregando quiz...</div>;
  if (quizQuery.isError) {
    return (
      <div className="form-card">
        <p className="error">{getErrorMessage(quizQuery.error, "Erro ao carregar quiz")}</p>
        <button onClick={onClose} className="btn-secondary">
          Fechar
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="form-card">
        <h3>{quiz ? "Editar Quiz" : "Criar Quiz"}</h3>
        {/* Recriado ao criar o quiz, para os campos mostrarem os valores salvos. */}
        <QuizForm key={quiz?.id ?? "new-quiz"} quiz={quiz} onSubmit={saveQuiz} onCancel={onClose} onDelete={deleteQuiz} />
        {quiz && !questionForm && (
          <div className="quiz-questions-management">
            <div className="quiz-questions-header">
              <h4>
                Questões do Quiz
                {quiz.questions.length > 0 && <span className="question-count">({quiz.questions.length})</span>}
              </h4>
              <button onClick={() => setQuestionForm("new")} className="btn-primary">
                + Adicionar Questão
              </button>
            </div>
            {quiz.questions.length > 0 ? (
              <div className="questions-list">
                {quiz.questions.map((question, index) => (
                  <div key={question.id} className="question-item">
                    <div className="question-header">
                      <div className="question-number">{index + 1}</div>
                      <div className="question-content">
                        <strong>{question.question}</strong>
                        <div className="question-options-preview">
                          {parseOptions(question.options).map((option, optIndex) => (
                            <div
                              key={optIndex}
                              className={`question-option-preview ${optIndex === question.correctAnswer ? "correct" : ""}`}
                            >
                              {String.fromCharCode(65 + optIndex)}. {option}
                              {optIndex === question.correctAnswer && " ✓"}
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="question-actions">
                        <button onClick={() => setQuestionForm(question)} className="btn-secondary">
                          Editar
                        </button>
                        <button onClick={() => deleteQuestion(question.id)} className="btn-danger-small">
                          Deletar
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-questions">
                <p className="muted">Nenhuma questão ainda.</p>
                <p className="muted">Clique em "Adicionar Questão" para começar!</p>
              </div>
            )}
          </div>
        )}
      </div>

      {quiz && questionForm && (
        <QuestionForm
          key={questionForm === "new" ? "new-question" : questionForm.id}
          question={questionForm === "new" ? null : questionForm}
          onSubmit={saveQuestion}
          onCancel={() => setQuestionForm(null)}
        />
      )}
    </>
  );
}

type QuizFormProps = {
  quiz: Quiz | null;
  onSubmit: (values: QuizInput) => Promise<unknown>;
  onCancel: () => void;
  onDelete: () => void;
};

function QuizForm({ quiz, onSubmit, onCancel, onDelete }: QuizFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof quizSchema>, unknown, z.output<typeof quizSchema>>({
    resolver: zodResolver(quizSchema),
    defaultValues: {
      title: quiz?.title ?? "",
      description: quiz?.description ?? "",
      passingScore: quiz?.passingScore ?? 70,
      maxAttempts: quiz?.maxAttempts ?? null,
      shuffleQuestions: quiz?.shuffleQuestions ?? false,
      shuffleOptions: quiz?.shuffleOptions ?? false,
    },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className="form-group">
        <label>Título *</label>
        <input {...register("title")} aria-invalid={!!errors.title} />
        <FieldError error={errors.title} />
      </div>
      <div className="form-group">
        <label>Descrição</label>
        <textarea {...register("description")} rows={3} />
        <FieldError error={errors.description} />
      </div>
      <div className="form-group">
        <label>Nota Mínima para Aprovação (%)</label>
        <input
          {...register("passingScore", { setValueAs: optionalNumber(undefined) })}
          type="number"
          min="0"
          max="100"
          aria-invalid={!!errors.passingScore}
        />
        <FieldError error={errors.passingScore} />
      </div>
      <div className="form-group">
        <label>Limite de tentativas por aluno</label>
        <input
          {...register("maxAttempts", { setValueAs: optionalNumber(null) })}
          type="number"
          min="1"
          max="100"
          placeholder="Ilimitado"
          aria-invalid={!!errors.maxAttempts}
        />
        <small className="form-hint">Deixe em branco para permitir tentativas ilimitadas.</small>
        <FieldError error={errors.maxAttempts} />
      </div>
      <div className="form-group">
        <label>
          <input {...register("shuffleQuestions")} type="checkbox" /> Embaralhar a ordem das questões
        </label>
        <label>
          <input {...register("shuffleOptions")} type="checkbox" /> Embaralhar a ordem das alternativas
        </label>
      </div>
      <div className="form-actions">
        <button type="button" onClick={onCancel} className="btn-secondary">
          {quiz ? "Fechar" : "Cancelar"}
        </button>
        {quiz && (
          <button type="button" onClick={onDelete} className="btn-danger">
            Deletar Quiz
          </button>
        )}
        <button type="submit" className="btn-primary" disabled={isSubmitting}>
          {quiz ? "Salvar" : "Criar"}
        </button>
      </div>
    </form>
  );
}
