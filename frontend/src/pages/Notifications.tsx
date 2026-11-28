import { useState } from "react";
import { getErrorMessage } from "../api/client";
import { useNotificationMutations, useNotifications } from "../api/notificationQueries";
import { EmptyState } from "../components/EmptyState";
import { PageHeader } from "../components/PageHeader";
import { Pagination } from "../components/Pagination";
import { useToast } from "../context/useToast";
import type { Notification } from "../types";
import { formatDateTime } from "../utils/date";
import { NOTIFICATION_TYPE_ICONS, labelOf } from "../utils/labels";

const PAGE_SIZE = 50;

export default function NotificationsPage() {
  const { showToast } = useToast();
  const [page, setPage] = useState(1);
  const notificationsQuery = useNotifications(page, PAGE_SIZE);
  const { markRead, markAllRead, remove } = useNotificationMutations();

  if (notificationsQuery.isPending) return <div className="loading">Carregando notificações...</div>;
  if (notificationsQuery.isError) {
    return <div className="error">{getErrorMessage(notificationsQuery.error, "Erro ao carregar notificações")}</div>;
  }

  const { notifications, unreadCount, pagination } = notificationsQuery.data;
  const fail = (fallback: string) => (err: unknown) => showToast(getErrorMessage(err, fallback), "error");

  const handleDelete = (notification: Notification) => {
    if (!confirm("Deseja deletar esta notificação?")) return;
    remove.mutate(notification, {
      // Apagar o último item de uma página volta para a anterior.
      onSuccess: () => {
        if (notifications.length === 1 && page > 1) setPage(page - 1);
      },
      onError: fail("Erro ao deletar notificação"),
    });
  };

  return (
    <div className="notifications-page">
      <PageHeader
        title="Notificações"
        subtitle="Veja os avisos importantes sobre matrículas, comentários, certificados e mais."
        actions={
          unreadCount > 0 ? (
            <button
              onClick={() => markAllRead.mutate(undefined, { onError: fail("Erro ao marcar todas como lidas") })}
              className="btn-primary"
              disabled={markAllRead.isPending}
            >
              Marcar todas como lidas ({unreadCount})
            </button>
          ) : null
        }
      />

      {notifications.length === 0 ? (
        <EmptyState title="Nenhuma notificação" />
      ) : (
        <div className="notifications-list-page">
          {notifications.map((notification) => (
            <div key={notification.id} className={`notification-card ${!notification.read ? "unread" : ""}`}>
              <div className="notification-icon-large">{labelOf(NOTIFICATION_TYPE_ICONS, notification.type)}</div>
              <div className="notification-content-full">
                <div className="notification-header">
                  <strong>{notification.title}</strong>
                  <div>
                    {!notification.read && (
                      <button
                        onClick={() => markRead.mutate(notification.id, { onError: fail("Erro ao marcar como lida") })}
                        className="btn-icon-small"
                        title="Marcar como lida"
                        aria-label="Marcar como lida"
                      >
                        ✓
                      </button>
                    )}
                    <button
                      onClick={() => handleDelete(notification)}
                      className="btn-icon-small"
                      title="Deletar"
                      aria-label="Deletar notificação"
                    >
                      ×
                    </button>
                  </div>
                </div>
                <p>{notification.message}</p>
                <small>{formatDateTime(notification.createdAt)}</small>
              </div>
            </div>
          ))}
        </div>
      )}

      <Pagination page={page} totalPages={pagination.totalPages} onChange={setPage} />
    </div>
  );
}
