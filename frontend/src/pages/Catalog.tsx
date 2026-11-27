import { useEffect, useState } from "react";
import { Pagination } from "../components/Pagination";
import { useDebouncedValue } from "../utils/useDebouncedValue";
import { Link } from "react-router-dom";
import { api, getErrorMessage } from "../api/client";
import { useAuth } from "../context/useAuth";
import type { Course, CourseCategory, CoursesPage, Favorite, MyEnrollment, QueryParams } from "../types";
import { PageHeader } from "../components/PageHeader";
import { EmptyState } from "../components/EmptyState";
import { useToast } from "../context/useToast";
import { DIFFICULTY_LABELS, labelOf } from "../utils/labels";

export default function CatalogPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [courses, setCourses] = useState<Course[]>([]);
  const [categories, setCategories] = useState<CourseCategory[]>([]);
  const [myEnrollments, setMyEnrollments] = useState<string[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const debouncedSearch = useDebouncedValue(searchTerm);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Cursos: recarregados conforme filtros e página (a busca espera o usuário parar de digitar).
  useEffect(() => {
    let cancelled = false;
    async function fetchCourses() {
      try {
        const params: QueryParams = { status: "PUBLISHED", page, limit: 12 };
        if (selectedCategory) params.categoryId = selectedCategory;
        if (selectedDifficulty) params.difficulty = selectedDifficulty;
        if (debouncedSearch) params.search = debouncedSearch;

        const { data } = await api.get<CoursesPage>("/courses", { params });
        if (cancelled) return;
        setCourses(data.courses);
        setTotalPages(data.pagination.totalPages);
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err, "Erro ao carregar cursos"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchCourses();
    return () => {
      cancelled = true;
    };
  }, [selectedCategory, selectedDifficulty, debouncedSearch, page]);

  // Dados que não dependem dos filtros: carregados uma vez.
  useEffect(() => {
    async function fetchData() {
      try {
        const [categoriesRes, enrollmentsRes, favoritesRes] = await Promise.all([
          api.get<CourseCategory[]>("/categories"),
          user ? api.get<MyEnrollment[]>("/enrollments/my") : Promise.resolve({ data: [] as MyEnrollment[] }),
          user
            ? api.get<Favorite[]>("/favorites").catch(() => ({ data: [] as Favorite[] }))
            : Promise.resolve({ data: [] as Favorite[] }),
        ]);

        setCategories(categoriesRes.data);
        
        if (enrollmentsRes.data) {
          const enrolledIds = enrollmentsRes.data.map((e) => e.courseId);
          setMyEnrollments(enrolledIds);
        }
        
        if (favoritesRes.data && Array.isArray(favoritesRes.data)) {
          const favoriteIds = favoritesRes.data.map((f) => f.courseId);
          setFavorites(favoriteIds);
        }
      } catch (err) {
        setError(getErrorMessage(err, "Erro ao carregar dados"));
      }
    }
    fetchData();
  }, [user]);

  // Mudar um filtro volta para a primeira página.
  const changeFilter = <T,>(setter: (value: T) => void) => (value: T) => {
    setter(value);
    setPage(1);
  };

  const handleEnroll = async (courseId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    try {
      await api.post("/enrollments", { courseId });
      setMyEnrollments([...myEnrollments, courseId]);
      showToast("Matriculado com sucesso!", "success");
    } catch (err) {
      showToast(getErrorMessage(err, "Erro ao se matricular"), "error");
    }
  };

  const isEnrolled = (courseId: string) => myEnrollments.includes(courseId);
  const isOwnCourse = (course: Course) => course.instructor?.id === user?.id;
  const isFavorite = (courseId: string) => favorites.includes(courseId);

  const handleToggleFavorite = async (courseId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    try {
      if (isFavorite(courseId)) {
        await api.delete(`/favorites/${courseId}`);
        setFavorites(favorites.filter((id) => id !== courseId));
      } else {
        await api.post("/favorites", { courseId });
        setFavorites([...favorites, courseId]);
      }
    } catch (err) {
      showToast(getErrorMessage(err, "Erro ao favoritar curso"), "error");
    }
  };

  if (loading) return <div className="loading">Carregando cursos...</div>;
  if (error) return <p className="error">{error}</p>;

  return (
    <div className="catalog">
      <PageHeader
        className="catalog-header"
        title="Catálogo de Cursos"
        subtitle="Explore os cursos disponíveis e matricule-se para começar a aprender."
        actions={
          (user?.role === "INSTRUCTOR" || user?.role === "ADMIN") ? (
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
          value={searchTerm}
          onChange={(e) => changeFilter(setSearchTerm)(e.target.value)}
          className="search-input"
        />
        <select
          value={selectedCategory}
          onChange={(e) => changeFilter(setSelectedCategory)(e.target.value)}
        >
          <option value="">Todas as categorias</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
        <select
          value={selectedDifficulty}
          onChange={(e) => changeFilter(setSelectedDifficulty)(e.target.value)}
        >
          <option value="">Todas as dificuldades</option>
          <option value="BEGINNER">{DIFFICULTY_LABELS.BEGINNER}</option>
          <option value="INTERMEDIATE">{DIFFICULTY_LABELS.INTERMEDIATE}</option>
          <option value="ADVANCED">{DIFFICULTY_LABELS.ADVANCED}</option>
        </select>
      </div>

      {courses.length === 0 && (
        <EmptyState
          title="Nenhum curso encontrado"
          description="Ajuste os filtros ou limpe a busca para ver mais opções de cursos."
        />
      )}
      
      <div className="course-grid">
        {courses.map((course) => (
          <div key={course.id} className="course-card">
            <Link to={`/course/${course.id}`} style={{ textDecoration: "none", color: "inherit" }}>
              {course.coverImageUrl ? (
                <img src={course.coverImageUrl} alt={course.title} />
              ) : (
                <div className="placeholder-img">Sem capa</div>
              )}
              <div className="course-body">
                <h3>{course.title}</h3>
                <p className="muted">{course.description}</p>
                <div className="course-meta">
                  <span>{labelOf(DIFFICULTY_LABELS, course.difficulty ?? "BEGINNER")}</span>
                  <span>{course.durationHours ?? 0}h</span>
                  {course.category && <span>{course.category.name}</span>}
                </div>
                <small className="muted">
                  Instrutor: {course.instructor?.name ?? "N/D"}
                </small>
              </div>
            </Link>
            <div className="course-actions">
              <button
                onClick={(e) => handleToggleFavorite(course.id, e)}
                className={`btn-icon ${isFavorite(course.id) ? "favorited" : ""}`}
                title={isFavorite(course.id) ? "Remover dos favoritos" : "Adicionar aos favoritos"}
                aria-label={isFavorite(course.id) ? "Remover curso dos favoritos" : "Adicionar curso aos favoritos"}
              >
                {isFavorite(course.id) ? "❤️" : "🤍"}
              </button>
              {isOwnCourse(course) ? (
                <span className="badge-enrolled">Seu curso</span>
              ) : (
                <>
                  {isEnrolled(course.id) ? (
                    <span className="badge-enrolled">Matriculado</span>
                  ) : (
                    <button
                      onClick={(e) => handleEnroll(course.id, e)}
                      className="btn-enroll"
                    >
                      Matricular-se
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      <Pagination page={page} totalPages={totalPages} onChange={setPage} />
    </div>
  );
}
