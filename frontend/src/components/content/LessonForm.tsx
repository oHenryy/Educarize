import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { lessonFields } from "@shared/content";
import type { LessonInput } from "../../api/contentQueries";
import type { Lesson } from "../../types";
import { optionalNumber } from "../../utils/quizForm";
import FieldError from "../forms/FieldError";

const schema = z.object(lessonFields);

type LessonFormProps = {
  heading: string;
  submitLabel: string;
  initial?: Pick<Lesson, "title" | "description" | "videoUrl" | "durationMinutes">;
  className?: string;
  /** Formulário dentro da lista de aulas usa um título menor. */
  compact?: boolean;
  onSubmit: (values: LessonInput) => Promise<unknown>;
  onCancel: () => void;
};

export default function LessonForm({ heading, submitLabel, initial, className = "", compact, onSubmit, onCancel }: LessonFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: initial?.title ?? "",
      description: initial?.description ?? "",
      videoUrl: initial?.videoUrl ?? "",
      durationMinutes: initial?.durationMinutes ?? 0,
    },
  });

  const Heading = compact ? "h4" : "h3";

  return (
    <div className={`form-card ${className}`.trim()}>
      <Heading>{heading}</Heading>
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
          <label>URL do Vídeo (YouTube/Vimeo)</label>
          <input {...register("videoUrl")} type="url" placeholder="https://youtube.com/watch?v=..." />
          <FieldError error={errors.videoUrl} />
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>Duração (minutos)</label>
            <input
              {...register("durationMinutes", { setValueAs: optionalNumber(undefined) })}
              type="number"
              min="0"
              aria-invalid={!!errors.durationMinutes}
            />
            <FieldError error={errors.durationMinutes} />
          </div>
        </div>
        <div className="form-actions">
          <button type="button" onClick={onCancel} className="btn-secondary">
            Cancelar
          </button>
          <button type="submit" className="btn-primary" disabled={isSubmitting}>
            {submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
