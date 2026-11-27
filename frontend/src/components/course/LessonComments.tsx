import { useState } from "react";
import { getErrorMessage } from "../../api/client";
import { useCommentMutations, useLessonComments } from "../../api/courseQueries";
import { useAuth } from "../../context/useAuth";
import { useToast } from "../../context/useToast";
import type { LessonComment } from "../../types";
import { formatRelativeDate } from "../../utils/date";

type LessonCommentsProps = { lessonId: string };

/** Comentários e respostas de uma aula (estilo fórum). */
export default function LessonComments({ lessonId }: LessonCommentsProps) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const { data: comments = [] } = useLessonComments(lessonId);
  const { create, update, remove } = useCommentMutations(lessonId);
  const [newComment, setNewComment] = useState("");
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState("");
  const [editingComment, setEditingComment] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");

  const canModerate = user?.role === "ADMIN";

  const handleSubmitComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    create.mutate(
      { content: newComment.trim() },
      {
        onSuccess: () => setNewComment(""),
        onError: (err) => showToast(getErrorMessage(err, "Erro ao adicionar comentário"), "error"),
      }
    );
  };

  const handleSubmitReply = (parentId: string) => {
    if (!replyContent.trim()) return;
    create.mutate(
      { content: replyContent.trim(), parentId },
      {
        onSuccess: () => {
          setReplyContent("");
          setReplyingTo(null);
        },
        onError: (err) => showToast(getErrorMessage(err, "Erro ao responder comentário"), "error"),
      }
    );
  };

  const handleDelete = (commentId: string, replyCount = 0) => {
    const message =
      replyCount > 0
        ? `Tem certeza que deseja deletar este comentário? As ${replyCount} resposta(s) dele também serão removidas.`
        : "Tem certeza que deseja deletar este comentário?";
    if (!confirm(message)) return;
    remove.mutate(commentId, {
      onError: (err) => showToast(getErrorMessage(err, "Erro ao deletar comentário"), "error"),
    });
  };

  const startEditing = (comment: LessonComment) => {
    setEditingComment(comment.id);
    setEditContent(comment.content);
    setReplyingTo(null);
  };

  const cancelEditing = () => {
    setEditingComment(null);
    setEditContent("");
  };

  const handleUpdate = (commentId: string) => {
    if (!editContent.trim()) return;
    update.mutate(
      { id: commentId, content: editContent.trim() },
      {
        onSuccess: cancelEditing,
        onError: (err) => showToast(getErrorMessage(err, "Erro ao atualizar comentário"), "error"),
      }
    );
  };

  /** Cabeçalho, edição e conteúdo, iguais para comentários e respostas. */
  const renderBody = (comment: LessonComment, replyCount?: number) => (
    <>
      <div className="comment-header">
        <div className="comment-author">
          {comment.user.avatarUrl ? (
            <img src={comment.user.avatarUrl} alt={comment.user.name} className="comment-avatar" />
          ) : (
            <div className="comment-avatar-placeholder">{comment.user.name.charAt(0).toUpperCase()}</div>
          )}
          <div>
            <strong>{comment.user.name}</strong>
            <span className="comment-date">{formatRelativeDate(comment.createdAt)}</span>
          </div>
        </div>
        {(comment.user.id === user?.id || canModerate) && (
          <div className="comment-actions">
            {comment.user.id === user?.id && (
              <button onClick={() => startEditing(comment)} className="btn-secondary">
                Editar
              </button>
            )}
            <button onClick={() => handleDelete(comment.id, replyCount)} className="btn-danger-small">
              Deletar
            </button>
          </div>
        )}
      </div>
      {editingComment === comment.id ? (
        <div className="edit-comment-form">
          <textarea value={editContent} onChange={(e) => setEditContent(e.target.value)} rows={3} className="comment-input" />
          <div className="edit-actions">
            <button onClick={cancelEditing} className="btn-secondary">
              Cancelar
            </button>
            <button onClick={() => handleUpdate(comment.id)} className="btn-primary" disabled={!editContent.trim()}>
              Salvar
            </button>
          </div>
        </div>
      ) : (
        <p className="comment-content">{comment.content}</p>
      )}
    </>
  );

  return (
    <div className="comments-section">
      <h3>Comentários ({comments.length})</h3>
      <form onSubmit={handleSubmitComment} className="comment-form">
        <textarea
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Adicione um comentário..."
          rows={3}
          className="comment-input"
        />
        <button type="submit" className="btn-primary" disabled={!newComment.trim() || create.isPending}>
          Comentar
        </button>
      </form>
      <div className="comments-list">
        {comments.length === 0 ? (
          <p className="muted">Nenhum comentário ainda. Seja o primeiro a comentar!</p>
        ) : (
          comments.map((comment) => (
            <div key={comment.id} className="comment-item">
              {renderBody(comment, comment.replies?.length ?? 0)}
              {!replyingTo && editingComment !== comment.id && (
                <button onClick={() => setReplyingTo(comment.id)} className="btn-link">
                  Responder
                </button>
              )}
              {replyingTo === comment.id && (
                <div className="reply-form">
                  <textarea
                    value={replyContent}
                    onChange={(e) => setReplyContent(e.target.value)}
                    placeholder="Escreva uma resposta..."
                    rows={2}
                    className="comment-input"
                  />
                  <div className="reply-actions">
                    <button
                      onClick={() => {
                        setReplyingTo(null);
                        setReplyContent("");
                      }}
                      className="btn-secondary"
                    >
                      Cancelar
                    </button>
                    <button
                      onClick={() => handleSubmitReply(comment.id)}
                      className="btn-primary"
                      disabled={!replyContent.trim() || create.isPending}
                    >
                      Responder
                    </button>
                  </div>
                </div>
              )}
              {comment.replies && comment.replies.length > 0 && (
                <div className="replies-list">
                  {comment.replies.map((reply) => (
                    <div key={reply.id} className="reply-item">
                      {renderBody(reply)}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
