import { useState } from "react";
import { useActivityLogs, type ActivityLogParams } from "../api/adminQueries";
import { getErrorMessage } from "../api/client";
import { Pagination } from "../components/Pagination";
import { formatDateTime } from "../utils/date";
import { ACTIVITY_ACTION_LABELS, RESOURCE_TYPE_LABELS, labelOf, optionsOf } from "../utils/labels";
import { useDebouncedValue } from "../utils/useDebouncedValue";

type Filters = Omit<ActivityLogParams, "page">;

export default function AdminActivityLogsPage() {
  const [filters, setFilters] = useState<Filters>({ action: "", resourceType: "", userId: "" });
  const [page, setPage] = useState(1);
  // O ID é digitado: a consulta espera o usuário parar.
  const userId = useDebouncedValue(filters.userId.trim());
  const logsQuery = useActivityLogs({ ...filters, userId, page });

  // Mudar um filtro volta para a primeira página.
  const changeFilter = (change: Partial<Filters>) => {
    setFilters((prev) => ({ ...prev, ...change }));
    setPage(1);
  };

  if (logsQuery.isPending) return <div className="loading">Carregando logs...</div>;
  if (logsQuery.isError) return <div className="error">{getErrorMessage(logsQuery.error, "Erro ao carregar logs")}</div>;

  const { logs, pagination } = logsQuery.data;

  return (
    <div className="admin-page">
      <header className="page-header">
        <div>
          <h1>Logs de Atividades</h1>
          <p className="muted">
            Acompanhe todas as ações relevantes realizadas na plataforma para fins de auditoria e segurança.
          </p>
        </div>
        <div className="users-info">Total: {pagination.total} registros</div>
      </header>

      <div className="filters-section" style={{ marginBottom: "20px" }}>
        <div className="filter-group">
          <label>
            Ação:
            <select value={filters.action} onChange={(e) => changeFilter({ action: e.target.value })}>
              <option value="">Todas</option>
              {optionsOf(ACTIVITY_ACTION_LABELS).map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Tipo de Recurso:
            <select value={filters.resourceType} onChange={(e) => changeFilter({ resourceType: e.target.value })}>
              <option value="">Todos</option>
              {optionsOf(RESOURCE_TYPE_LABELS).map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            ID do Usuário:
            <input
              type="text"
              value={filters.userId}
              onChange={(e) => changeFilter({ userId: e.target.value })}
              placeholder="Filtrar por ID do usuário"
            />
          </label>
        </div>
      </div>

      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Data/Hora</th>
              <th>Ação</th>
              <th>Descrição</th>
              <th>Usuário</th>
              <th>Tipo de Recurso</th>
              <th>ID do Recurso</th>
            </tr>
          </thead>
          <tbody>
            {logs.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: "center" }}>
                  Nenhum log encontrado
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id}>
                  <td>{formatDateTime(log.createdAt)}</td>
                  <td>
                    <span className="badge">{labelOf(ACTIVITY_ACTION_LABELS, log.action)}</span>
                  </td>
                  <td>{log.description || "-"}</td>
                  <td>{log.user ? `${log.user.name} (${log.user.email})` : "Sistema"}</td>
                  <td>
                    {log.resourceType ? (
                      <span className="badge-secondary">{labelOf(RESOURCE_TYPE_LABELS, log.resourceType)}</span>
                    ) : (
                      "-"
                    )}
                  </td>
                  <td>
                    {log.resourceId ? (
                      <code style={{ fontSize: "0.85em" }} title={log.resourceId}>
                        {log.resourceId.substring(0, 8)}...
                      </code>
                    ) : (
                      "-"
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Pagination page={page} totalPages={pagination.totalPages} onChange={setPage} />
    </div>
  );
}
