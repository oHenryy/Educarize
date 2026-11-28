import { useState } from "react";
import { Link } from "react-router-dom";
import { getErrorMessage } from "../api/client";
import { useNotificationMutations, useNotifications } from "../api/notificationQueries";
import { useToast } from "../context/useToast";
import { formatDateTime } from "../utils/date";
import { NOTIFICATION_TYPE_ICONS, labelOf } from "../utils/labels";

const DROPDOWN_LIMIT = 10;

/** Sino do menu: as notificações novas chegam pelo socket direto no cache (ver useRealtimeSync). */
export default function Notifications() {
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const notificationsQuery = useNotifications(1, DROPDOWN_LIMIT);
  const { markRead, markAllRead } = useNotificationMutations();
  const notifications = notificationsQuery.data?.notifications ?? [];
  const unreadCount = notificationsQuery.data?.unreadCount ?? 0;

  const fail = (fallback: string) => (err: unknown) => showToast(getErrorMessage(err, fallback), "error");

  const toggle = () => {
    // Ao abrir, confere com o servidor (ex.: leituras feitas em outra aba).
    if (!open) notificationsQuery.refetch();
    setOpen(!open);
  };

  return (
    <div className="notifications-container">
      <button
        onClick={toggle}
        className="notifications-button"
        title="Notificações"
        aria-label={unreadCount > 0 ? `Você tem ${unreadCount} notificações não lidas` : "Notificações"}
      >
        🔔
        {unreadCount > 0 && <span className="notification-badge">{unreadCount > 9 ? "9+" : unreadCount}</span>}
      </button>

      {open && (
        <>
          <div className="notifications-overlay" onClick={() => setOpen(false)} />
          <div className="notifications-dropdown">
            <div className="notifications-header">
              <h4>Notificações</h4>
              {unreadCount > 0 && (
                <button
                  onClick={() => markAllRead.mutate(undefined, { onError: fail("Erro ao marcar todas como lidas") })}
                  className="btn-link-small"
                >
                  Marcar todas como lidas
                </button>
              )}
            </div>
            <div className="notifications-list">
              {notificationsQuery.isPending ? (
                <div className="loading">Carregando...</div>
              ) : notificationsQuery.isError ? (
                <p className="muted">{getErrorMessage(notificationsQuery.error, "Erro ao carregar notificações")}</p>
              ) : notifications.length === 0 ? (
                <p className="muted">Nenhuma notificação</p>
              ) : (
                notifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={`notification-item ${!notification.read ? "unread" : ""}`}
                    onClick={() => {
                      if (!notification.read) markRead.mutate(notification.id, { onError: fail("Erro ao marcar como lida") });
                    }}
                  >
                    <div className="notification-icon">{labelOf(NOTIFICATION_TYPE_ICONS, notification.type)}</div>
                    <div className="notification-content">
                      <strong>{notification.title}</strong>
                      <p>{notification.message}</p>
                      <small>{formatDateTime(notification.createdAt)}</small>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="notifications-footer">
              <Link to="/notifications" onClick={() => setOpen(false)} className="btn-link">
                Ver todas as notificações
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
