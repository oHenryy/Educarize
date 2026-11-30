import type { ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/useAuth";
import type { Role } from "../../types";
import { ROLE_LABELS, labelOf } from "../../utils/labels";
import { STAFF_ROLES } from "../../utils/roles";
import Notifications from "../Notifications";
import { EmailVerificationNotice } from "./EmailVerificationNotice";
import { PageErrorBoundary } from "./PageErrorBoundary";

type NavItem = { to: string; label: string; roles?: Role[] };

/** Menu na ordem exibida; itens com `roles` só aparecem para esses papéis (as rotas têm a mesma guarda). */
const NAV_ITEMS: NavItem[] = [
  { to: "/catalog", label: "Catálogo" },
  { to: "/learning-paths", label: "Trilhas" },
  { to: "/search", label: "Busca" },
  { to: "/favorites", label: "Favoritos" },
  { to: "/messages", label: "Mensagens" },
  { to: "/instructor/dashboard", label: "Dashboard Instrutor", roles: STAFF_ROLES },
  { to: "/instructor/courses", label: "Meus Cursos", roles: STAFF_ROLES },
  { to: "/instructor/learning-paths", label: "Minhas Trilhas", roles: STAFF_ROLES },
  { to: "/admin/dashboard", label: "Admin", roles: ["ADMIN"] },
  { to: "/admin/users", label: "Usuários", roles: ["ADMIN"] },
  { to: "/admin/categories", label: "Categorias", roles: ["ADMIN"] },
  { to: "/admin/activity-logs", label: "Logs", roles: ["ADMIN"] },
  { to: "/profile", label: "Perfil" },
];

const navLinkClass = ({ isActive }: { isActive: boolean }) => `nav-link${isActive ? " nav-link-active" : ""}`;

export function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="layout">
      <header className="navbar">
        <div className="brand">
          <Link to="/catalog">Educarize</Link>
        </div>
        <nav className="nav-links">
          {user &&
            NAV_ITEMS.filter((item) => !item.roles || item.roles.includes(user.role)).map((item) => (
              <NavLink key={item.to} to={item.to} className={navLinkClass}>
                {item.label}
              </NavLink>
            ))}
        </nav>
        <div className="user-area">
          {user ? (
            <div className="user-box">
              <Notifications />
              <span className="avatar">{user.name.substring(0, 1).toUpperCase()}</span>
              <div className="user-info">
                <strong>{user.name}</strong>
                <small>{labelOf(ROLE_LABELS, user.role)}</small>
              </div>
              <button className="ghost" onClick={handleLogout}>
                Sair
              </button>
            </div>
          ) : (
            <div className="auth-links">
              <Link to="/login">Entrar</Link>
              <Link to="/register" className="primary">
                Criar conta
              </Link>
            </div>
          )}
        </div>
      </header>
      {user && !user.emailVerifiedAt && <EmailVerificationNotice />}
      <main className="main">
        <PageErrorBoundary resetKey={location.pathname}>{children}</PageErrorBoundary>
      </main>
    </div>
  );
}
