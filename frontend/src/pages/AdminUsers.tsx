import { useState } from "react";
import { useAdminUsers } from "../api/adminQueries";
import { getErrorMessage } from "../api/client";
import { Pagination } from "../components/Pagination";
import { UserRow } from "../components/admin/UserRow";
import { useAuth } from "../context/useAuth";
import { useDebouncedValue } from "../utils/useDebouncedValue";

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  // A busca espera o usuário parar de digitar.
  const debouncedSearch = useDebouncedValue(search.trim());
  const usersQuery = useAdminUsers(page, debouncedSearch);

  if (usersQuery.isPending) return <div className="loading">Carregando usuários...</div>;
  if (usersQuery.isError) return <div className="error">{getErrorMessage(usersQuery.error, "Erro ao carregar usuários")}</div>;

  const { users, pagination } = usersQuery.data;

  return (
    <div className="admin-users">
      <header className="page-header">
        <div>
          <h1>Gestão de Usuários</h1>
          <p className="muted">
            Visualize, filtre e gerencie os usuários da plataforma, incluindo papéis, redefinição de senha e
            transferência de cursos e trilhas entre instrutores.
          </p>
        </div>
        <div className="users-info">Total: {pagination.total} usuários</div>
      </header>

      <div className="users-header">
        <div className="search-box">
          <input
            type="text"
            placeholder="Buscar por nome ou email..."
            aria-label="Buscar usuários"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
      </div>

      <div className="users-table">
        <table>
          <thead>
            <tr>
              <th>Nome</th>
              <th>Email</th>
              <th>Papel</th>
              <th>Cursos Criados</th>
              <th>Trilhas Criadas</th>
              <th>Matrículas</th>
              <th>Cadastrado em</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {users.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: "center" }}>
                  Nenhum usuário encontrado
                </td>
              </tr>
            ) : (
              users.map((user) => <UserRow key={user.id} user={user} isSelf={user.id === currentUser?.id} />)
            )}
          </tbody>
        </table>
      </div>

      <Pagination page={page} totalPages={pagination.totalPages} onChange={setPage} />
    </div>
  );
}
