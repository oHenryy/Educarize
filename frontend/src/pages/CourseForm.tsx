import { useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { courseFields, courseStatus } from "@shared/content";
import { api, getErrorMessage } from "../api/client";
import { useCourse, type CourseDetails } from "../api/courseQueries";
import { queryKeys } from "../api/queryClient";
import FilePicker from "../components/FilePicker";
import FieldError from "../components/forms/FieldError";
import { useAuth } from "../context/useAuth";
import { useToast } from "../context/useToast";
import type { CourseCategory } from "../types";
import { DIFFICULTY_LABELS, STATUS_LABELS, optionsOf } from "../utils/labels";
import { optionalNumber } from "../utils/quizForm";

const schema = z.object({ ...courseFields, status: courseStatus.optional() });
type FormInput = z.input<typeof schema>;
type FormOutput = z.output<typeof schema>;

export default function CourseFormPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const isEdit = !!id;
  const canEditCourses = user?.role === "INSTRUCTOR" || user?.role === "ADMIN";

  const categories = useQuery({
    queryKey: ["categories"],
    queryFn: async () => (await api.get<CourseCategory[]>("/categories")).data,
    enabled: canEditCourses,
  });
  const courseQuery = useCourse(isEdit && canEditCourses ? id : undefined);
  const course = courseQuery.data;

  if (!canEditCourses) return <Navigate to="/catalog" replace />;
  if (course && course.instructor?.id !== user?.id && user?.role !== "ADMIN") {
    return <Navigate to="/instructor/courses" replace />;
  }

  const loadError = categories.error ?? courseQuery.error;
  return (
    <div className="course-form-page">
      <header className="page-header">
        <div>
          <h1>{isEdit ? "Editar Curso" : "Criar Novo Curso"}</h1>
          <p className="muted">
            Defina as informações principais do curso. Depois você poderá organizar módulos, aulas e quizzes.
          </p>
        </div>
        <button onClick={() => navigate(-1)} className="btn-secondary">
          ← Voltar
        </button>
      </header>

      {loadError && <p className="error">{getErrorMessage(loadError, "Erro ao carregar dados")}</p>}

      {/* No modo edição o formulário só aparece com o curso carregado (os campos começam com os dados salvos). */}
      {isEdit && courseQuery.isPending ? (
        <div className="loading">Carregando curso...</div>
      ) : (
        <CourseFormFields key={course?.id ?? "new"} course={isEdit ? course : undefined} categories={categories.data ?? []} />
      )}
    </div>
  );
}

function CourseFormFields({ course, categories }: { course?: CourseDetails; categories: CourseCategory[] }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const isAdmin = user?.role === "ADMIN";
  const originalStatus = course?.status ?? "DRAFT";
  const lockedBySuspension = !isAdmin && originalStatus === "SUSPENDED";

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: course?.title ?? "",
      description: course?.description ?? "",
      coverImageUrl: course?.coverImageUrl ?? "",
      durationHours: course?.durationHours ?? 0,
      difficulty: (course?.difficulty as FormInput["difficulty"]) ?? "BEGINNER",
      categoryId: course?.categoryId ?? course?.category?.id ?? "",
      requireQuizzesForCertificate: !!course?.requireQuizzesForCertificate,
      status: (course?.status as FormInput["status"]) ?? "DRAFT",
    },
  });
  const coverImageUrl = useWatch({ control, name: "coverImageUrl" });

  const save = useMutation({
    mutationFn: async (values: FormOutput) => {
      if (course) return (await api.put<{ id: string }>(`/courses/${course.id}`, values)).data;
      // Status só existe na edição: um curso novo sempre começa como rascunho.
      return (await api.post<{ id: string }>("/courses", { ...values, status: undefined })).data;
    },
    onSuccess: async (saved) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.course(saved.id) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.courseLists }),
      ]);
      if (course) {
        showToast("Curso atualizado com sucesso!", "success");
        navigate("/instructor/courses");
      } else {
        showToast("Curso criado com sucesso!", "success");
        // Segue para a edição, onde é possível publicar o curso.
        navigate(`/instructor/courses/${saved.id}/edit`);
      }
    },
    onError: (err) => setSubmitError(getErrorMessage(err, "Erro ao salvar curso")),
  });

  const onSubmit = (values: FormOutput) => {
    setSubmitError(null);
    save.mutate(values);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="course-form" noValidate>
      {submitError && <p className="error">{submitError}</p>}

      <div className="form-group">
        <label htmlFor="title">Título *</label>
        <input id="title" type="text" {...register("title")} aria-invalid={!!errors.title} />
        <FieldError error={errors.title} />
      </div>

      <div className="form-group">
        <label htmlFor="description">Descrição</label>
        <textarea id="description" {...register("description")} rows={4} />
        <FieldError error={errors.description} />
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="coverImageUrl">URL da Capa</label>
          <input id="coverImageUrl" type="url" {...register("coverImageUrl")} placeholder="https://exemplo.com/imagem.jpg" />
          <FilePicker
            purpose="cover"
            label="Enviar imagem"
            onUploaded={(file) => setValue("coverImageUrl", file.url, { shouldDirty: true })}
          />
          {coverImageUrl && <img src={coverImageUrl} alt="Pré-visualização da capa" className="cover-preview" />}
          <FieldError error={errors.coverImageUrl} />
        </div>

        <div className="form-group">
          <label htmlFor="durationHours">Carga Horária (horas)</label>
          <input
            id="durationHours"
            type="number"
            min="0"
            {...register("durationHours", { setValueAs: optionalNumber(undefined) })}
            aria-invalid={!!errors.durationHours}
          />
          <FieldError error={errors.durationHours} />
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="difficulty">Dificuldade</label>
          <select id="difficulty" {...register("difficulty")}>
            {optionsOf(DIFFICULTY_LABELS).map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="categoryId">Categoria</label>
          <select id="categoryId" {...register("categoryId")}>
            <option value="">Sem categoria</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="requireQuizzesForCertificate">
          <input id="requireQuizzesForCertificate" type="checkbox" {...register("requireQuizzesForCertificate")} /> Exigir
          aprovação em todos os quizzes para emitir o certificado
        </label>
      </div>

      {course && (
        <div className="form-group">
          <label htmlFor="status">Status</label>
          <select id="status" {...register("status")} disabled={lockedBySuspension}>
            <option value="DRAFT">{STATUS_LABELS.DRAFT}</option>
            <option value="PUBLISHED">{STATUS_LABELS.PUBLISHED}</option>
            <option value="ARCHIVED">{STATUS_LABELS.ARCHIVED}</option>
            {(isAdmin || originalStatus === "SUSPENDED") && <option value="SUSPENDED">{STATUS_LABELS.SUSPENDED}</option>}
          </select>
          {lockedBySuspension && (
            <small className="muted">Este curso foi suspenso por um administrador e só pode ser reativado por ele.</small>
          )}
        </div>
      )}

      <div className="form-actions">
        <button type="button" onClick={() => navigate(-1)} className="btn-secondary">
          Cancelar
        </button>
        <button type="submit" className="btn-primary" disabled={save.isPending}>
          {save.isPending ? "Salvando..." : course ? "Atualizar" : "Criar"}
        </button>
      </div>
    </form>
  );
}
