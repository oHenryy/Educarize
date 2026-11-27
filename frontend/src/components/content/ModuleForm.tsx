import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { moduleFields } from "@shared/content";
import type { ModuleInput } from "../../api/contentQueries";
import FieldError from "../forms/FieldError";

const schema = z.object(moduleFields);

type ModuleFormProps = {
  heading: string;
  submitLabel: string;
  initial?: { title: string; description?: string | null };
  className?: string;
  onSubmit: (values: ModuleInput) => Promise<unknown>;
  onCancel: () => void;
};

export default function ModuleForm({ heading, submitLabel, initial, className = "", onSubmit, onCancel }: ModuleFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { title: initial?.title ?? "", description: initial?.description ?? "" },
  });

  return (
    <div className={`form-card ${className}`.trim()}>
      <h3>{heading}</h3>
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
