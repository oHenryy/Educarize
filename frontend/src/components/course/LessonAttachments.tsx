import { useState } from "react";
import { formatBytes } from "../../api/files";
import { getErrorMessage } from "../../api/client";
import { useAttachmentMutations, useLessonAttachments } from "../../api/lessonQueries";
import type { LessonAttachment } from "../../types";
import { ATTACHMENT_CATEGORY_LABELS, FILE_TYPE_LABELS, labelOf } from "../../utils/labels";
import AttachmentForm from "./AttachmentForm";

interface LessonAttachmentsProps {
  lessonId: string;
  canEdit?: boolean;
}

const FILE_TYPE_ICONS: Record<string, string> = {
  PDF: "📄",
  ZIP: "📦",
  VIDEO: "🎥",
  LINK: "🔗",
  DOCUMENT: "📝",
  IMAGE: "🖼️",
  OTHER: "📎",
};

/** Só abre links http(s): bloqueia javascript:, data: e similares. */
function openSafely(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;
    window.open(parsed.href, "_blank", "noopener,noreferrer");
    return true;
  } catch {
    return false;
  }
}

/** Agrupa os materiais por categoria (sem categoria conta como "Outro"). */
function groupByCategory(attachments: LessonAttachment[]) {
  return attachments.reduce<Record<string, LessonAttachment[]>>((groups, attachment) => {
    const category = attachment.category || "OTHER";
    (groups[category] ??= []).push(attachment);
    return groups;
  }, {});
}

export default function LessonAttachments({ lessonId, canEdit = false }: LessonAttachmentsProps) {
  const attachmentsQuery = useLessonAttachments(lessonId);
  const { remove, registerDownload } = useAttachmentMutations(lessonId);
  const [error, setError] = useState<string | null>(null);
  // null: formulário fechado; "new": material novo; senão, o material em edição.
  const [editing, setEditing] = useState<LessonAttachment | "new" | null>(null);
  const [filterCategory, setFilterCategory] = useState("");

  const handleDelete = (id: string) => {
    if (!confirm("Tem certeza que deseja excluir este material?")) return;
    remove.mutate(id, { onError: (err) => setError(getErrorMessage(err, "Erro ao excluir material")) });
  };

  const handleDownload = (attachment: LessonAttachment) => {
    // O registro do download não impede a abertura do arquivo.
    registerDownload.mutate(attachment.id);
    if (!openSafely(attachment.fileUrl)) setError("Link do material inválido");
  };

  if (attachmentsQuery.isPending) {
    return <div className="attachments-loading">Carregando materiais...</div>;
  }

  // Os botões de filtro mostram todas as categorias; a lista, só a escolhida.
  const groups = groupByCategory(attachmentsQuery.data ?? []);
  const visibleGroups = Object.entries(groups).filter(([category]) => !filterCategory || category === filterCategory);

  return (
    <div className="lesson-attachments">
      <div className="attachments-header">
        <h3>📚 Materiais de Apoio</h3>
        <div className="attachments-actions">
          {filterCategory && (
            <button type="button" onClick={() => setFilterCategory("")} className="btn-secondary btn-small">
              Limpar filtro
            </button>
          )}
          {canEdit && (
            <button
              type="button"
              onClick={() => setEditing(editing ? null : "new")}
              className="btn-primary btn-small"
            >
              {editing ? "Cancelar" : "Adicionar Material"}
            </button>
          )}
        </div>
      </div>

      {attachmentsQuery.isError && (
        <div className="error">{getErrorMessage(attachmentsQuery.error, "Erro ao carregar materiais")}</div>
      )}
      {error && <div className="error">{error}</div>}

      {editing && (
        <AttachmentForm
          key={editing === "new" ? "new" : editing.id}
          lessonId={lessonId}
          attachment={editing === "new" ? null : editing}
          onDone={() => setEditing(null)}
        />
      )}

      {visibleGroups.length === 0 ? (
        <div className="empty-attachments">
          <p>Nenhum material de apoio disponível para esta aula.</p>
        </div>
      ) : (
        <>
          <div className="category-filters">
            {Object.keys(groups).map((category) => (
              <button
                key={category}
                type="button"
                className={`category-filter ${filterCategory === category ? "active" : ""}`}
                onClick={() => setFilterCategory(filterCategory === category ? "" : category)}
              >
                {labelOf(ATTACHMENT_CATEGORY_LABELS, category)} ({groups[category].length})
              </button>
            ))}
          </div>

          {visibleGroups.map(([category, attachments]) => (
            <div key={category} className="attachment-category-group">
              {!filterCategory && <h4 className="category-title">{labelOf(ATTACHMENT_CATEGORY_LABELS, category)}</h4>}
              <div className="attachments-list">
                {attachments.map((attachment) => (
                  <div key={attachment.id} className="attachment-item">
                    {attachment.thumbnailUrl ? (
                      <img src={attachment.thumbnailUrl} alt={attachment.name} className="attachment-thumbnail" />
                    ) : (
                      <div className="attachment-icon">
                        {FILE_TYPE_ICONS[attachment.fileType] || FILE_TYPE_ICONS.OTHER}
                      </div>
                    )}
                    <div className="attachment-content">
                      <h5>{attachment.name}</h5>
                      {attachment.description && <p className="attachment-description">{attachment.description}</p>}
                      <div className="attachment-meta">
                        <span className="file-type">{labelOf(FILE_TYPE_LABELS, attachment.fileType)}</span>
                        {!!attachment.fileSize && <span className="file-size">{formatBytes(attachment.fileSize)}</span>}
                        {attachment.downloadCount > 0 && (
                          <span className="download-count">
                            {attachment.downloadCount} {attachment.downloadCount === 1 ? "download" : "downloads"}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="attachment-actions">
                      <button type="button" onClick={() => handleDownload(attachment)} className="btn-primary btn-small">
                        Download
                      </button>
                      {canEdit && (
                        <>
                          <button
                            type="button"
                            onClick={() => setEditing(attachment)}
                            className="btn-secondary btn-small"
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(attachment.id)}
                            className="btn-danger btn-small"
                            disabled={remove.isPending}
                          >
                            Excluir
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
