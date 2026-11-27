import { useState, type FormEvent } from "react";
import { getErrorMessage } from "../../api/client";
import { useLessonNotes, useNoteMutations } from "../../api/lessonQueries";
import { useToast } from "../../context/useToast";
import type { Note } from "../../types";

interface LessonNotesProps {
  lessonId: string;
}

/** Anotações pessoais de quem está estudando a aula (só a própria pessoa as vê). */
export default function LessonNotes({ lessonId }: LessonNotesProps) {
  const { showToast } = useToast();
  const notesQuery = useLessonNotes(lessonId);
  const { save, remove } = useNoteMutations(lessonId);
  const [showForm, setShowForm] = useState(false);
  const [content, setContent] = useState("");
  const [editingNote, setEditingNote] = useState<Note | null>(null);

  const closeForm = () => {
    setShowForm(false);
    setEditingNote(null);
    setContent("");
  };

  const handleSubmitNote = (e: FormEvent) => {
    e.preventDefault();
    if (!content.trim()) {
      showToast("Por favor, digite uma anotação", "error");
      return;
    }
    save.mutate(
      { id: editingNote?.id, content: content.trim() },
      {
        onSuccess: closeForm,
        onError: (err) => showToast(getErrorMessage(err, "Erro ao salvar anotação"), "error"),
      }
    );
  };

  const handleDeleteNote = (noteId: string) => {
    if (!confirm("Deseja deletar esta anotação?")) return;
    remove.mutate(noteId, {
      onSuccess: () => {
        if (editingNote?.id === noteId) closeForm();
      },
      onError: (err) => showToast(getErrorMessage(err, "Erro ao deletar anotação"), "error"),
    });
  };

  const handleEditNote = (note: Note) => {
    setEditingNote(note);
    setContent(note.content);
    setShowForm(true);
  };

  if (notesQuery.isPending) return <div className="loading">Carregando anotações...</div>;
  const notes = notesQuery.data ?? [];

  return (
    <div className="lesson-notes">
      <div className="notes-header">
        <h4>Minhas Anotações</h4>
        <button onClick={() => (showForm ? closeForm() : setShowForm(true))} className="btn-secondary-small">
          {showForm ? "Cancelar" : "+ Nova Anotação"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmitNote} className="note-form">
          <textarea
            name="note"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={4}
            placeholder="Digite sua anotação sobre esta aula..."
            required
          />
          <div className="form-actions">
            <button type="submit" className="btn-primary-small" disabled={save.isPending}>
              {editingNote ? "Atualizar" : "Salvar"}
            </button>
            <button type="button" onClick={closeForm} className="btn-secondary-small">
              Cancelar
            </button>
          </div>
        </form>
      )}

      <div className="notes-list">
        {notesQuery.isError ? (
          <p className="muted">Não foi possível carregar suas anotações.</p>
        ) : notes.length === 0 ? (
          <p className="muted">Nenhuma anotação ainda. Adicione uma anotação para não esquecer pontos importantes!</p>
        ) : (
          notes.map((note) => (
            <div key={note.id} className="note-item">
              <div className="note-header">
                <small>{new Date(note.updatedAt || note.createdAt).toLocaleString("pt-BR")}</small>
                <div>
                  <button onClick={() => handleEditNote(note)} className="btn-icon-small" title="Editar">
                    ✏️
                  </button>
                  <button
                    onClick={() => handleDeleteNote(note.id)}
                    className="btn-icon-small"
                    title="Deletar"
                    disabled={remove.isPending}
                  >
                    🗑️
                  </button>
                </div>
              </div>
              <p className="note-content">{note.content}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
