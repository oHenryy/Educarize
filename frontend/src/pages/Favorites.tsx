import { Link } from "react-router-dom";
import { getErrorMessage } from "../api/client";
import { useMyFavorites, useToggleFavorite } from "../api/courseQueries";
import { EmptyState } from "../components/EmptyState";
import { PageHeader } from "../components/PageHeader";
import { CourseCard } from "../components/course/CourseCard";
import { useToast } from "../context/useToast";

export default function FavoritesPage() {
  const favoritesQuery = useMyFavorites(true);
  const toggleFavorite = useToggleFavorite();
  const { showToast } = useToast();

  const handleRemoveFavorite = (courseId: string) => {
    if (!confirm("Deseja remover este curso dos favoritos?")) return;
    toggleFavorite.mutate(
      { courseId, isFavorite: true },
      { onError: (err) => showToast(getErrorMessage(err, "Erro ao remover favorito"), "error") }
    );
  };

  if (favoritesQuery.isPending) return <div className="loading">Carregando favoritos...</div>;
  if (favoritesQuery.isError) {
    return <div className="error">{getErrorMessage(favoritesQuery.error, "Erro ao carregar favoritos")}</div>;
  }

  const favorites = favoritesQuery.data;

  return (
    <div className="favorites-page">
      <PageHeader title="Meus Favoritos" subtitle="Cursos que você salvou para assistir mais tarde." />

      {favorites.length === 0 ? (
        <EmptyState title="Você ainda não tem cursos favoritados.">
          <Link to="/catalog" className="btn-primary">
            Explorar Cursos
          </Link>
        </EmptyState>
      ) : (
        <div className="course-grid">
          {favorites.map((favorite) => (
            <CourseCard key={favorite.id} course={favorite.course}>
              <Link to={`/course/${favorite.courseId}`} className="btn-primary">
                Ver Curso
              </Link>
              <button
                onClick={() => handleRemoveFavorite(favorite.courseId)}
                className="btn-secondary"
                disabled={toggleFavorite.isPending && toggleFavorite.variables?.courseId === favorite.courseId}
              >
                Remover
              </button>
            </CourseCard>
          ))}
        </div>
      )}
    </div>
  );
}
