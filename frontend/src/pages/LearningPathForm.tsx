import { useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { learningPathFields } from "@shared/content";
import { getErrorMessage } from "../api/client";
import { useLearningPath, useSavePath } from "../api/pathQueries";
import FieldError from "../components/forms/FieldError";
import { useAuth } from "../context/useAuth";
import type { LearningPath } from "../types";
import { DIFFICULTY_LABELS, STATUS_LABELS, optionsOf } from "../utils/labels";
import { optionalNumber } from "../utils/quizForm";

const schema = z.object(learningPathFields);
type FormInput = z.input<typeof schema>;
type FormOutput = z.output<typeof schema>;

export default function LearningPathFormPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const isEditing = !!id;
  const canManage = user?.role === "INSTRUCTOR" || user?.role === "ADMIN";
  const pathQuery = useLearningPath(id, isEditing && canManage);

  if (!canManage) return <Navigate to="/catalog" replace />;

  return (
    <div className="learning-path-form-page">
      <header className="page-header">
        <div>
          <h1>{isEditing ? "Editar Trilha" : "Nova Trilha de Aprendizado"}</h1>
          <p className="muted">
            Defina uma jornada de aprendizado composta por vários cursos, com dificuldade e duração estimada.
          </p>
        </div>
        <button onClick={() => navigate("/instructor/learning-paths")} className="btn-secondary">
          Cancelar
        </button>
      </header>

      {/* Na edição o formulário só aparece com a trilha carregada (os campos começam com os dados salvos). */}
      {isEditing && pathQuery.isPending ? (
        <div className="loading">Carregando trilha...</div>
      ) : isEditing && pathQuery.isError ? (
        <div className="error">{getErrorMessage(pathQuery.error, "Erro ao carregar trilha")}</div>
      ) : (
        <PathFormFields key={pathQuery.data?.id ?? "new"} path={isEditing ? pathQuery.data : undefined} />
      )}
    </div>
  );
}

function PathFormFields({ path }: { path?: LearningPath }) {
  const navigate = useNavigate();
  const save = useSavePath();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: path?.title ?? "",
      description: path?.description ?? "",
      coverImageUrl: path?.coverImageUrl ?? "",
      difficulty: (path?.difficulty as FormInput["difficulty"]) ?? null,
      estimatedHours: path?.estimatedHours ?? null,
      status: (path?.status as FormInput["status"]) ?? "DRAFT",
    },
  });

  const onSubmit = (values: FormOutput) => {
    setSubmitError(null);
    save.mutate(
      { ...values, id: path?.id },
      {
        onSuccess: () => navigate("/instructor/learning-paths"),
        onError: (err) => setSubmitError(getErrorMessage(err, "Erro ao salvar trilha")),
      }
    );
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="form" noValidate>
      {submitError && <div className="error">{submitError}</div>}

      <div className="form-group">
        <label htmlFor="title">Título *</label>
        <input
          id="title"
          type="text"
          {...register("title")}
          aria-invalid={!!errors.title}
          placeholder="Ex: Desenvolvimento Web Completo"
        />
        <FieldError error={errors.title} />
      </div>

      <div className="form-group">
        <label htmlFor="description">Descrição</label>
        <textarea
          id="description"
          {...register("description")}
          rows={4}
          placeholder="Descreva o objetivo e conteúdo desta trilha..."
        />
        <FieldError error={errors.description} />
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="coverImageUrl">URL da Imagem de Capa</label>
          <input id="coverImageUrl" type="url" {...register("coverImageUrl")} placeholder="https://exemplo.com/imagem.jpg" />
          <FieldError error={errors.coverImageUrl} />
        </div>

        <div className="form-group">
          <label htmlFor="difficulty">Dificuldade</label>
          {/* "Selecione..." envia null: a trilha fica sem dificuldade. */}
          <select id="difficulty" {...register("difficulty", { setValueAs: (value) => value || null })}>
            <option value="">Selecione...</option>
            {optionsOf(DIFFICULTY_LABELS).map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <FieldError error={errors.difficulty} />
        </div>

        <div className="form-group">
          <label htmlFor="estimatedHours">Horas Estimadas</label>
          <input
            id="estimatedHours"
            type="number"
            min="0"
            {...register("estimatedHours", { setValueAs: optionalNumber(null) })}
            aria-invalid={!!errors.estimatedHours}
            placeholder="Ex: 40"
          />
          <FieldError error={errors.estimatedHours} />
        </div>

        <div className="form-group">
          <label htmlFor="status">Status</label>
          <select id="status" {...register("status")}>
            <option value="DRAFT">{STATUS_LABELS.DRAFT}</option>
            <option value="PUBLISHED">{STATUS_LABELS.PUBLISHED}</option>
            <option value="ARCHIVED">{STATUS_LABELS.ARCHIVED}</option>
          </select>
        </div>
      </div>

      <div className="form-actions">
        <button type="submit" className="btn-primary" disabled={save.isPending}>
          {save.isPending ? "Salvando..." : path ? "Atualizar" : "Criar Trilha"}
        </button>
        <button type="button" onClick={() => navigate("/instructor/learning-paths")} className="btn-secondary">
          Cancelar
        </button>
      </div>
    </form>
  );
}
