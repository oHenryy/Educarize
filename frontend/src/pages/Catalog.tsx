import { useState } from "react";
import { Link } from "react-router-dom";
import { getErrorMessage } from "../api/client";
import { useCatalogCourses, useCategories, type CatalogParams } from "../api/catalogQueries";
import { useEnroll, useMyEnrollments, useMyFavorites, useToggleFavorite } from "../api/courseQueries";
import { EmptyState } from "../components/EmptyState";
import { PageHeader } from "../components/PageHeader";
import { Pagination } from "../components/Pagination";
import { CourseCard } from "../components/course/CourseCard";
import { useAuth } from "../context/useAuth";
import { useToast } from "../context/useToast";
import type { Course } from "../types";
import { DIFFICULTY_LABELS, optionsOf } from "../utils/labels";
import { useDebouncedValue } from "../utils/useDebouncedValue";
import { isStaff } from "../utils/roles";

type Filters = Omit<CatalogParams, "page">;

export default function CatalogPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [filters, setFilters] = useState<Filters>({ search: "", categoryId: "", difficulty: "" });
  const [page, setPage] = useState(1);
  // A busca espera o usuário parar de digitar.
  const search = useDebouncedValue(filters.search);

  const coursesQuery = useCatalogCourses({ ...filters, search, page });
  const { data: categories = [] } = useCategories();
  const { data: enrollments = [] } = useMyEnrollments(!!user);
  const { data: favorites = [] } = useMyFavorites(!!user);
  const enroll = useEnroll();
  const toggleFavorite = useToggleFavorite();

  // Mudar um filtro volta para a primeira página.
  const changeFilter = (change: Partial<Filters>) => {
    setFilters((prev) => ({ ...prev, ...change }));
    setPage(1);
  };

  const isEnrolled = (courseId: string) => enrollments.some((e) => e.courseId === courseId);
  const isFavorite = (courseId: string) => favorites.some((f) => f.courseId === courseId);
  const isOwnCourse = (course: Course) => course.instructor?.id === user?.id;

  const handleEnroll = (courseId: string) =>
    enroll.mutate(courseId, {
      onSuccess: () => showToast("Matriculado com sucesso!", "success"),
      onError: (err) => showToast(getErrorMessage(err, "Erro ao se matricular"), "error"),
    });

  const handleToggleFavorite = (courseId: string) =>
    toggleFavorite.mutate(
      { courseId, isFavorite: isFavorite(courseId) },
      { onError: (err) => showToast(getErrorMessage(err, "Erro ao favoritar curso"), "error") }
    );

  if (coursesQuery.isPending) return <div className="loading">Carregando cursos...</div>;
  if (coursesQuery.isError) return <p className="error">{getErrorMessage(coursesQuery.error, "Erro ao carregar cursos")}</p>;

  const { courses, pagination } = coursesQuery.data;

  return (
    <div className="catalog">
      <PageHeader
        className="catalog-header"
        title="Catálogo de Cursos"
        subtitle="Explore os cursos disponíveis e matricule-se para começar a aprender."
        actions={
          isStaff(user?.role) ? (
            <Link to="/instructor/courses" className="btn-primary">
              Meus Cursos
            </Link>
          ) : null
        }
      />

      <div className="filters">
        <input
          type="text"
          placeholder="Buscar cursos..."
          aria-label="Buscar cursos"
          value={filters.search}
          onChange={(e) => changeFilter({ search: e.target.value })}
          className="search-input"
        />
        <select
          aria-label="Categoria"
          value={filters.categoryId}
          onChange={(e) => changeFilter({ categoryId: e.target.value })}
        >
          <option value="">Todas as categorias</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Dificuldade"
          value={filters.difficulty}
          onChange={(e) => changeFilter({ difficulty: e.target.value })}
        >
          <option value="">Todas as dificuldades</option>
          {optionsOf(DIFFICULTY_LABELS).map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {courses.length === 0 && (
        <EmptyState
          title="Nenhum curso encontrado"
          description="Ajuste os filtros ou limpe a busca para ver mais opções de cursos."
        />
      )}

      <div className="course-grid">
        {courses.map((course) => {
          const favorite = isFavorite(course.id);
          return (
            <CourseCard key={course.id} course={course}>
              <button
                onClick={() => handleToggleFavorite(course.id)}
                className={`btn-icon ${favorite ? "favorited" : ""}`}
                title={favorite ? "Remover dos favoritos" : "Adicionar aos favoritos"}
                aria-label={favorite ? "Remover curso dos favoritos" : "Adicionar curso aos favoritos"}
                disabled={toggleFavorite.isPending && toggleFavorite.variables?.courseId === course.id}
              >
                {favorite ? "❤️" : "🤍"}
              </button>
              {isOwnCourse(course) ? (
                <span className="badge-enrolled">Seu curso</span>
              ) : isEnrolled(course.id) ? (
                <span className="badge-enrolled">Matriculado</span>
              ) : (
                <button
                  onClick={() => handleEnroll(course.id)}
                  className="btn-enroll"
                  disabled={enroll.isPending && enroll.variables === course.id}
                >
                  Matricular-se
                </button>
              )}
            </CourseCard>
          );
        })}
      </div>

      <Pagination page={page} totalPages={pagination.totalPages} onChange={setPage} />
    </div>
  );
}
