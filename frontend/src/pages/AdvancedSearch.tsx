import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { getErrorMessage } from "../api/client";
import {
  useAdvancedSearch,
  useCategories,
  usePopularTags,
  useSearchSuggestions,
  type AdvancedSearchFilters,
  type AdvancedSearchParams,
} from "../api/catalogQueries";
import { EmptyState } from "../components/EmptyState";
import { Pagination } from "../components/Pagination";
import { CourseCard } from "../components/course/CourseCard";
import { useAuth } from "../context/useAuth";
import { DIFFICULTY_LABELS, STATUS_LABELS, optionsOf } from "../utils/labels";
import { useDebouncedValue } from "../utils/useDebouncedValue";

const EMPTY_FILTERS: AdvancedSearchFilters = {
  query: "",
  categoryId: "",
  difficulty: "",
  status: "",
  tags: [],
  minRating: "",
};

export default function AdvancedSearchPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  // Filtros em edição no formulário; a busca só roda com os filtros enviados (`submitted`).
  const [filters, setFilters] = useState<AdvancedSearchFilters>(EMPTY_FILTERS);
  const [submitted, setSubmitted] = useState<AdvancedSearchParams | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const debouncedQuery = useDebouncedValue(filters.query.trim());

  const { data: categories = [] } = useCategories();
  const { data: popularTags = [] } = usePopularTags();
  const suggestionsQuery = useSearchSuggestions(debouncedQuery, showSuggestions);
  const results = useAdvancedSearch(submitted);

  const suggestions = showSuggestions ? suggestionsQuery.data : undefined;
  const hasSuggestions = !!suggestions && (suggestions.courses.length > 0 || suggestions.tags.length > 0);

  const update = (change: Partial<AdvancedSearchFilters>) => setFilters((prev) => ({ ...prev, ...change }));

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    setShowSuggestions(false);
    // Uma nova busca sempre começa na primeira página.
    setSubmitted({ ...filters, query: filters.query.trim(), page: 1 });
  };

  const handleTagToggle = (tagName: string) =>
    setFilters((prev) => ({
      ...prev,
      tags: prev.tags.includes(tagName) ? prev.tags.filter((t) => t !== tagName) : [...prev.tags, tagName],
    }));

  const clearFilters = () => {
    setFilters(EMPTY_FILTERS);
    setSubmitted(null);
    setShowSuggestions(false);
  };

  const data = results.data;
  const searching = results.isFetching;

  return (
    <div className="advanced-search-page">
      <h1>Busca Avançada</h1>

      <form onSubmit={handleSearch} className="search-form">
        <div className="search-main">
          <input
            type="text"
            placeholder="Buscar cursos, aulas, conteúdo..."
            aria-label="Termo de busca"
            value={filters.query}
            onChange={(e) => {
              update({ query: e.target.value });
              setShowSuggestions(true);
            }}
            className="search-input-large"
          />
          <button type="submit" className="btn-primary" disabled={searching}>
            {searching ? "Buscando..." : "Buscar"}
          </button>
        </div>

        {hasSuggestions && (
          <div className="search-suggestions">
            {suggestions.courses.length > 0 && (
              <div className="suggestions-section">
                <strong>Cursos:</strong>
                {suggestions.courses.map((course) => (
                  <Link key={course.id} to={`/course/${course.id}`} className="suggestion-item">
                    {course.title}
                  </Link>
                ))}
              </div>
            )}
            {suggestions.tags.length > 0 && (
              <div className="suggestions-section">
                <strong>Tags:</strong>
                {suggestions.tags.map((tag) => (
                  <button
                    key={tag.id}
                    type="button"
                    className="suggestion-item"
                    onClick={() => {
                      if (!filters.tags.includes(tag.name)) handleTagToggle(tag.name);
                      setShowSuggestions(false);
                    }}
                  >
                    #{tag.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="search-filters">
          <div className="filter-group">
            <label htmlFor="search-category">Categoria</label>
            <select
              id="search-category"
              value={filters.categoryId}
              onChange={(e) => update({ categoryId: e.target.value })}
            >
              <option value="">Todas as categorias</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="search-difficulty">Dificuldade</label>
            <select
              id="search-difficulty"
              value={filters.difficulty}
              onChange={(e) => update({ difficulty: e.target.value })}
            >
              <option value="">Todas</option>
              {optionsOf(DIFFICULTY_LABELS).map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="search-min-rating">Avaliação Mínima</label>
            <select
              id="search-min-rating"
              value={filters.minRating}
              onChange={(e) => update({ minRating: e.target.value })}
            >
              <option value="">Qualquer</option>
              <option value="4">4+ estrelas</option>
              <option value="3">3+ estrelas</option>
              <option value="2">2+ estrelas</option>
              <option value="1">1+ estrelas</option>
            </select>
          </div>

          {isAdmin && (
            <div className="filter-group">
              <label htmlFor="search-status">Status</label>
              <select id="search-status" value={filters.status} onChange={(e) => update({ status: e.target.value })}>
                <option value="">{STATUS_LABELS.PUBLISHED}</option>
                <option value="DRAFT">{STATUS_LABELS.DRAFT}</option>
                <option value="ARCHIVED">{STATUS_LABELS.ARCHIVED}</option>
                <option value="SUSPENDED">{STATUS_LABELS.SUSPENDED}</option>
              </select>
            </div>
          )}

          <button type="button" onClick={clearFilters} className="btn-secondary">
            Limpar Filtros
          </button>
        </div>

        {(popularTags.length > 0 || filters.tags.length > 0) && (
          <div className="tags-filter">
            {popularTags.length > 0 && (
              <>
                <label>Tags Populares</label>
                <div className="tags-list-filter">
                  {popularTags.map((tag) => (
                    <button
                      key={tag.id}
                      type="button"
                      className={`tag-filter-btn ${filters.tags.includes(tag.name) ? "active" : ""}`}
                      aria-pressed={filters.tags.includes(tag.name)}
                      onClick={() => handleTagToggle(tag.name)}
                    >
                      {tag.name} {tag._count?.courses ? `(${tag._count.courses})` : ""}
                    </button>
                  ))}
                </div>
              </>
            )}
            {filters.tags.length > 0 && (
              <div className="selected-tags">
                <strong>Tags selecionadas:</strong>
                {filters.tags.map((tag) => (
                  <span key={tag} className="selected-tag">
                    {tag}
                    <button
                      type="button"
                      onClick={() => handleTagToggle(tag)}
                      className="tag-remove-btn"
                      aria-label={`Remover a tag ${tag}`}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </form>

      {results.isError && <div className="error">{getErrorMessage(results.error, "Erro ao realizar busca")}</div>}

      {submitted && data && (
        data.courses.length === 0 ? (
          <EmptyState title="Nenhum curso encontrado com os filtros selecionados." />
        ) : (
          <>
            <div className="search-results-header">
              <h2>Resultados da Busca ({data.pagination.total})</h2>
            </div>

            <div className="course-grid">
              {data.courses.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>

            <Pagination
              page={submitted.page}
              totalPages={data.pagination.totalPages}
              onChange={(page) => setSubmitted({ ...submitted, page })}
            />
          </>
        )
      )}
    </div>
  );
}
