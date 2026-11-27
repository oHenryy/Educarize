import { useState, type FormEvent } from "react";
import { getErrorMessage } from "../../api/client";
import { useCourseReviews, useMyCourseReview, useReviewMutations, type ReviewInput } from "../../api/courseQueries";
import { useAuth } from "../../context/useAuth";
import { useToast } from "../../context/useToast";
import type { CourseReview } from "../../types";
import StarRating from "../StarRating";

interface CourseReviewsProps {
  courseId: string;
}

export default function CourseReviews({ courseId }: CourseReviewsProps) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const reviewsQuery = useCourseReviews(courseId);
  const { data: myReview = null } = useMyCourseReview(courseId, !!user);
  const { save, remove } = useReviewMutations(courseId);
  const [showForm, setShowForm] = useState(false);

  const handleSave = (input: ReviewInput) =>
    save.mutate(
      { ...input, id: myReview?.id },
      {
        onSuccess: () => setShowForm(false),
        onError: (err) => showToast(getErrorMessage(err, "Erro ao salvar avaliação"), "error"),
      }
    );

  const handleDelete = (reviewId: string) => {
    if (!confirm("Deseja deletar sua avaliação?")) return;
    remove.mutate(reviewId, {
      onError: (err) => showToast(getErrorMessage(err, "Erro ao deletar avaliação"), "error"),
    });
  };

  if (reviewsQuery.isPending) return <div className="loading">Carregando avaliações...</div>;
  if (reviewsQuery.isError) return <p className="error">Não foi possível carregar as avaliações.</p>;

  const { reviews, averageRating } = reviewsQuery.data;

  return (
    <div className="course-reviews">
      <div className="reviews-header">
        <div>
          <h3>Avaliações</h3>
          {averageRating > 0 && (
            <div className="average-rating">
              <StarRating rating={averageRating} readonly size="large" />
              <span className="rating-text">
                {averageRating.toFixed(1)} ({reviews.length} {reviews.length === 1 ? "avaliação" : "avaliações"})
              </span>
            </div>
          )}
        </div>
        {user && !myReview && (
          <button onClick={() => setShowForm(!showForm)} className="btn-primary">
            {showForm ? "Cancelar" : "Avaliar Curso"}
          </button>
        )}
      </div>

      {showForm ? (
        <ReviewForm
          // Ao editar, o formulário começa com a avaliação salva.
          key={myReview?.id ?? "new"}
          review={myReview}
          saving={save.isPending}
          onSubmit={handleSave}
          onCancel={myReview ? () => setShowForm(false) : undefined}
        />
      ) : (
        myReview && (
          <div className="my-review">
            <div className="review-header">
              <div>
                <strong>Sua Avaliação</strong>
                <StarRating rating={myReview.rating} readonly />
              </div>
              <div>
                <button onClick={() => setShowForm(true)} className="btn-secondary-small">
                  Editar
                </button>
                <button
                  onClick={() => handleDelete(myReview.id)}
                  className="btn-danger-small"
                  disabled={remove.isPending}
                >
                  Deletar
                </button>
              </div>
            </div>
            {myReview.comment && <p>{myReview.comment}</p>}
          </div>
        )
      )}

      <div className="reviews-list">
        {reviews.length === 0 ? (
          <p className="muted">Nenhuma avaliação ainda. Seja o primeiro a avaliar!</p>
        ) : (
          reviews.map((review) => (
            <div key={review.id} className="review-item">
              <div className="review-user">
                {review.user.avatarUrl ? (
                  <img src={review.user.avatarUrl} alt={review.user.name} className="avatar-small" />
                ) : (
                  <div className="avatar-small">{review.user.name.substring(0, 1).toUpperCase()}</div>
                )}
                <div>
                  <strong>{review.user.name}</strong>
                  <small>{new Date(review.createdAt).toLocaleDateString("pt-BR")}</small>
                </div>
              </div>
              <StarRating rating={review.rating} readonly />
              {review.comment && <p className="review-comment">{review.comment}</p>}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

type ReviewFormProps = {
  review: CourseReview | null;
  saving: boolean;
  onSubmit: (input: ReviewInput) => void;
  onCancel?: () => void;
};

function ReviewForm({ review, saving, onSubmit, onCancel }: ReviewFormProps) {
  const [rating, setRating] = useState(review?.rating ?? 0);
  const [comment, setComment] = useState(review?.comment ?? "");

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (rating) onSubmit({ rating, comment });
  };

  return (
    <form onSubmit={handleSubmit} className="review-form">
      <div className="form-group">
        <label>Avaliação</label>
        <StarRating rating={rating} onRatingChange={setRating} />
      </div>
      <div className="form-group">
        <label>Comentário (opcional)</label>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={4}
          placeholder="Compartilhe sua experiência com este curso..."
        />
      </div>
      <div className="form-actions">
        <button type="submit" className="btn-primary" disabled={!rating || saving}>
          {review ? "Atualizar Avaliação" : "Enviar Avaliação"}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="btn-secondary">
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}
