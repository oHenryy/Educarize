import { useState } from "react";
import { getErrorMessage } from "../../api/client";
import { useAllTags, useCourseTags, useTagMutations } from "../../api/courseQueries";
import { useAuth } from "../../context/useAuth";
import { useToast } from "../../context/useToast";
import { isStaff } from "../../utils/roles";

interface CourseTagsProps {
  courseId: string;
  canEdit?: boolean;
}

export default function CourseTags({ courseId, canEdit = false }: CourseTagsProps) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const editable = canEdit && isStaff(user?.role);
  const tagsQuery = useCourseTags(courseId);
  const { data: allTags = [] } = useAllTags(editable);
  const { add, remove } = useTagMutations(courseId);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTagName, setNewTagName] = useState("");
  const [selectedTagId, setSelectedTagId] = useState("");

  // Uma tag existente escolhida na lista tem preferência sobre o nome digitado.
  const tagName = (allTags.find((tag) => tag.id === selectedTagId)?.name ?? newTagName).trim();

  const handleAddTag = () => {
    if (!tagName) {
      showToast("Por favor, selecione uma tag ou digite um nome", "error");
      return;
    }
    add.mutate(tagName, {
      onSuccess: () => {
        setNewTagName("");
        setSelectedTagId("");
        setShowAddForm(false);
      },
      onError: (err) => showToast(getErrorMessage(err, "Erro ao adicionar tag"), "error"),
    });
  };

  const handleRemoveTag = (tagId: string) => {
    if (!confirm("Deseja remover esta tag?")) return;
    remove.mutate(tagId, {
      onError: (err) => showToast(getErrorMessage(err, "Erro ao remover tag"), "error"),
    });
  };

  if (tagsQuery.isPending) return <div className="loading">Carregando tags...</div>;
  const tags = tagsQuery.data ?? [];

  return (
    <div className="course-tags">
      <div className="tags-header">
        <h4>Tags</h4>
        {editable && (
          <button onClick={() => setShowAddForm(!showAddForm)} className="btn-secondary-small">
            {showAddForm ? "Cancelar" : "+ Adicionar Tag"}
          </button>
        )}
      </div>

      {showAddForm && editable && (
        <div className="add-tag-form">
          <select
            value={selectedTagId}
            onChange={(e) => setSelectedTagId(e.target.value)}
            style={{ marginBottom: "0.5rem" }}
          >
            <option value="">Ou selecione uma tag existente</option>
            {allTags.map((tag) => (
              <option key={tag.id} value={tag.id}>
                {tag.name} ({tag._count?.courses || 0} cursos)
              </option>
            ))}
          </select>
          <input
            type="text"
            value={newTagName}
            onChange={(e) => setNewTagName(e.target.value)}
            placeholder="Ou digite o nome de uma nova tag"
            style={{ marginBottom: "0.5rem" }}
          />
          <button onClick={handleAddTag} className="btn-primary-small" disabled={!tagName || add.isPending}>
            Adicionar
          </button>
        </div>
      )}

      <div className="tags-list">
        {tagsQuery.isError ? (
          <p className="muted">Não foi possível carregar as tags.</p>
        ) : tags.length === 0 ? (
          <p className="muted">Nenhuma tag adicionada</p>
        ) : (
          tags.map((courseTag) => (
            <span key={courseTag.id} className="tag-badge">
              {courseTag.tag.name}
              {editable && (
                <button
                  onClick={() => handleRemoveTag(courseTag.tagId)}
                  className="tag-remove"
                  title="Remover tag"
                  disabled={remove.isPending}
                >
                  ×
                </button>
              )}
            </span>
          ))
        )}
      </div>
    </div>
  );
}
