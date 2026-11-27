import { useState, type FormEvent } from "react";
import { getErrorMessage } from "../../api/client";
import { formatBytes } from "../../api/files";
import { useAttachmentMutations, type AttachmentInput } from "../../api/lessonQueries";
import type { LessonAttachment, UploadedFile } from "../../types";
import { ATTACHMENT_CATEGORY_LABELS, FILE_TYPE_LABELS, optionsOf } from "../../utils/labels";
import FilePicker from "../FilePicker";

type AttachmentFormProps = {
  lessonId: string;
  /** Material sendo editado; sem ele, o formulário cria um novo. */
  attachment?: LessonAttachment | null;
  onDone: () => void;
};

const fieldsOf = (attachment?: LessonAttachment | null) => ({
  name: attachment?.name ?? "",
  description: attachment?.description ?? "",
  fileUrl: attachment?.fileUrl ?? "",
  fileType: attachment?.fileType ?? "PDF",
  fileSize: attachment?.fileSize?.toString() ?? "",
  category: attachment?.category ?? "",
  order: attachment?.order?.toString() ?? "",
  thumbnailUrl: attachment?.thumbnailUrl ?? "",
});

/** Formulário de material de apoio: arquivo enviado ao Educarize (padrão) ou link para outro site. */
export default function AttachmentForm({ lessonId, attachment, onDone }: AttachmentFormProps) {
  const { save } = useAttachmentMutations(lessonId);
  const editing = !!attachment;
  const [source, setSource] = useState<"upload" | "link">(attachment && !attachment.fileId ? "link" : "upload");
  const [uploaded, setUploaded] = useState<UploadedFile | null>(null);
  const [formData, setFormData] = useState(() => fieldsOf(attachment));
  const [error, setError] = useState<string | null>(null);

  const setField = (field: keyof typeof formData) => (value: string) =>
    setFormData((current) => ({ ...current, [field]: value }));

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (source === "upload" && !editing && !uploaded) {
      setError("Escolha o arquivo a ser enviado");
      return;
    }
    const data: AttachmentInput = {
      name: formData.name,
      description: formData.description || undefined,
      category: formData.category || undefined,
      thumbnailUrl: formData.thumbnailUrl || undefined,
    };
    if (source === "link") {
      // Link externo (ao editar um material enviado, trocar por link descarta o arquivo antigo).
      data.fileUrl = formData.fileUrl;
      data.fileType = formData.fileType;
      if (formData.fileSize) data.fileSize = parseInt(formData.fileSize);
    } else if (!editing && uploaded) {
      // Link, tipo e tamanho são preenchidos pelo servidor a partir do arquivo.
      data.fileId = uploaded.id;
    }
    if (formData.order) data.order = parseInt(formData.order);

    setError(null);
    save.mutate(
      { id: attachment?.id, data },
      { onSuccess: onDone, onError: (err) => setError(getErrorMessage(err, "Erro ao salvar material")) }
    );
  };

  const handleUploaded = (file: UploadedFile) => {
    setUploaded(file);
    setError(null);
    // Sugere o nome do arquivo (sem extensão) se o nome ainda não foi preenchido.
    setFormData((current) => (current.name ? current : { ...current, name: file.name.replace(/\.[^.]+$/, "") }));
  };

  return (
    <form onSubmit={handleSubmit} className="attachment-form">
      {error && <div className="error">{error}</div>}

      <div className="form-row">
        <div className="form-group">
          <label>Nome *</label>
          <input type="text" value={formData.name} onChange={(e) => setField("name")(e.target.value)} required />
        </div>
        {source === "link" && (
          <div className="form-group">
            <label>Tipo *</label>
            <select value={formData.fileType} onChange={(e) => setField("fileType")(e.target.value)} required>
              {optionsOf(FILE_TYPE_LABELS).map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="attachment-source" role="radiogroup" aria-label="Origem do material">
        <label>
          <input type="radio" name="attachment-source" checked={source === "upload"} onChange={() => setSource("upload")} />
          Enviar arquivo
        </label>
        <label>
          <input type="radio" name="attachment-source" checked={source === "link"} onChange={() => setSource("link")} />
          Link externo
        </label>
      </div>

      <div className="form-group">
        <label>Descrição</label>
        <textarea value={formData.description} onChange={(e) => setField("description")(e.target.value)} rows={2} />
      </div>

      <div className="form-row">
        {source === "link" ? (
          <div className="form-group">
            <label>URL do Arquivo *</label>
            <input type="url" value={formData.fileUrl} onChange={(e) => setField("fileUrl")(e.target.value)} required />
          </div>
        ) : editing ? (
          <div className="form-group">
            <label>Arquivo</label>
            <p className="muted">Arquivo já enviado. Para trocá-lo, exclua o material e envie de novo, ou use um link externo.</p>
          </div>
        ) : (
          <div className="form-group">
            <label>Arquivo *</label>
            <FilePicker purpose="attachment" label="Escolher arquivo" onUploaded={handleUploaded} />
            {uploaded && (
              <p className="uploaded-file">
                ✓ {uploaded.name} ({formatBytes(uploaded.size)})
              </p>
            )}
          </div>
        )}
        <div className="form-group">
          <label>Categoria</label>
          <select value={formData.category} onChange={(e) => setField("category")(e.target.value)}>
            <option value="">Sem categoria</option>
            {optionsOf(ATTACHMENT_CATEGORY_LABELS).map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="form-row">
        {source === "link" && (
          <div className="form-group">
            <label>Tamanho (bytes)</label>
            <input type="number" value={formData.fileSize} onChange={(e) => setField("fileSize")(e.target.value)} />
          </div>
        )}
        <div className="form-group">
          <label>Ordem</label>
          <input type="number" value={formData.order} onChange={(e) => setField("order")(e.target.value)} />
        </div>
        <div className="form-group">
          <label>URL da Miniatura</label>
          <input type="url" value={formData.thumbnailUrl} onChange={(e) => setField("thumbnailUrl")(e.target.value)} />
        </div>
      </div>

      <button type="submit" className="btn-primary" disabled={save.isPending}>
        {editing ? "Atualizar" : "Adicionar"}
      </button>
    </form>
  );
}
