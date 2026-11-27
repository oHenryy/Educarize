import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import StarRating from "../StarRating";
import type { Course, CourseTag } from "../../types";
import { DIFFICULTY_LABELS, labelOf } from "../../utils/labels";

type CardCourse = Course & { averageRating?: number; totalReviews?: number; tags?: CourseTag[] };

/** Card de curso usado no catálogo, na busca e nos favoritos; `children` são as ações do rodapé. */
export function CourseCard({ course, children }: { course: CardCourse; children?: ReactNode }) {
  const { averageRating = 0, totalReviews = 0, tags = [] } = course;

  return (
    <div className="course-card">
      <Link to={`/course/${course.id}`} style={{ textDecoration: "none", color: "inherit" }}>
        {course.coverImageUrl ? (
          <img src={course.coverImageUrl} alt={course.title} />
        ) : (
          <div className="placeholder-img">Sem capa</div>
        )}
        <div className="course-body">
          <h3>{course.title}</h3>
          {course.description && <p className="muted">{course.description}</p>}
          <div className="course-meta">
            <span>{labelOf(DIFFICULTY_LABELS, course.difficulty ?? "BEGINNER")}</span>
            <span>{course.durationHours ?? 0}h</span>
            {course.category && <span>{course.category.name}</span>}
          </div>
          {averageRating > 0 && (
            <div className="course-rating">
              <StarRating rating={averageRating} readonly size="small" />
              <span className="rating-text-small">
                {averageRating.toFixed(1)} ({totalReviews} {totalReviews === 1 ? "avaliação" : "avaliações"})
              </span>
            </div>
          )}
          <small className="muted">Instrutor: {course.instructor?.name ?? "N/D"}</small>
          {tags.length > 0 && (
            <div className="course-tags-preview">
              {tags.slice(0, 3).map((ct) => (
                <span key={ct.id} className="tag-badge-small">
                  {ct.tag.name}
                </span>
              ))}
            </div>
          )}
        </div>
      </Link>
      {children && <div className="course-actions">{children}</div>}
    </div>
  );
}
