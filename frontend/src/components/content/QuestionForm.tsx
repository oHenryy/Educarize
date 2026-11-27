import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { questionFields } from "@shared/content";
import type { QuestionInput } from "../../api/contentQueries";
import type { QuizQuestion } from "../../types";
import { buildQuestionOptions, optionalNumber } from "../../utils/quizForm";
import { parseOptions } from "../../utils/quiz";
import FieldError from "../forms/FieldError";

const OPTION_COUNT = 4;
const optionText = z.string().max(500, "Opção deve ter no máximo 500 caracteres");

/** Até 4 alternativas no formulário; vazias são descartadas e a resposta é reindexada (como a API espera). */
const schema = z
  .object({
    question: questionFields.question,
    option1: optionText,
    option2: optionText,
    option3: optionText,
    option4: optionText,
    correctAnswer: z.coerce.number().int().min(0).max(OPTION_COUNT - 1),
    explanation: questionFields.explanation,
    order: questionFields.order,
  })
  .transform((values, ctx): QuestionInput => {
    const built = buildQuestionOptions([values.option1, values.option2, values.option3, values.option4], values.correctAnswer);
    if ("error" in built) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: built.message, path: [built.error === "options" ? "option2" : "correctAnswer"] });
      return z.NEVER;
    }
    return { question: values.question, ...built, explanation: values.explanation || null, order: values.order };
  });

type QuestionFormProps = {
  question?: QuizQuestion | null;
  onSubmit: (values: QuestionInput) => Promise<unknown>;
  onCancel: () => void;
};

export default function QuestionForm({ question, onSubmit, onCancel }: QuestionFormProps) {
  const options = question ? parseOptions(question.options) : [];
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      question: question?.question ?? "",
      option1: options[0] ?? "",
      option2: options[1] ?? "",
      option3: options[2] ?? "",
      option4: options[3] ?? "",
      correctAnswer: question?.correctAnswer ?? 0,
      explanation: question?.explanation ?? "",
      order: question?.order ?? 0,
    },
  });

  const optionError = (index: number) => errors[`option${index}` as "option1"];

  return (
    <div className="form-card">
      <h3>{question ? "Editar Questão" : "Adicionar Questão"}</h3>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="form-group">
          <label>Pergunta *</label>
          <textarea {...register("question")} rows={2} aria-invalid={!!errors.question} />
          <FieldError error={errors.question} />
        </div>
        {[1, 2, 3, 4].map((index) => (
          <div key={index} className="form-group">
            <label>
              Opção {index}
              {index <= 2 ? " *" : ""}
            </label>
            <input {...register(`option${index}` as "option1")} aria-invalid={!!optionError(index)} />
            <FieldError error={optionError(index)} />
          </div>
        ))}
        <div className="form-group">
          <label>Resposta Correta *</label>
          <select {...register("correctAnswer")} className="correct-answer-select">
            {["A", "B", "C", "D"].map((letter, index) => (
              <option key={letter} value={index}>
                Opção {index + 1} ({letter})
              </option>
            ))}
          </select>
          <small className="form-hint">Selecione qual opção é a resposta correta</small>
          <FieldError error={errors.correctAnswer} />
        </div>
        <div className="form-group">
          <label>Explicação da resposta</label>
          <textarea
            {...register("explanation")}
            rows={2}
            maxLength={2000}
            placeholder="Exibida ao aluno após o envio (quando aprovado ou sem tentativas restantes)"
          />
          <FieldError error={errors.explanation} />
        </div>
        <div className="form-group">
          <label>Ordem</label>
          <input {...register("order", { setValueAs: optionalNumber(undefined) })} type="number" min="0" />
          <FieldError error={errors.order} />
        </div>
        <div className="form-actions">
          <button type="button" onClick={onCancel} className="btn-secondary">
            Cancelar
          </button>
          <button type="submit" className="btn-primary" disabled={isSubmitting}>
            {question ? "Salvar" : "Criar"}
          </button>
        </div>
      </form>
    </div>
  );
}
