import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import type { Role } from "../types";

/**
 * Guarda das rotas internas: sem sessão, vai para o login (e volta depois); sem o papel exigido, vai para o catálogo.
 * As páginas dentro dela não precisam repetir a checagem.
 */
export function RequireAuth({ roles }: { roles?: Role[] }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <div className="loading">Carregando...</div>;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/catalog" replace />;
  return <Outlet />;
}
