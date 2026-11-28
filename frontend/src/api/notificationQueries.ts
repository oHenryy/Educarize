import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { api } from "./client";
import { queryKeys } from "./queryClient";
import type { Notification, Paginated } from "../types";

export type NotificationsPage = { notifications: Notification[]; unreadCount: number; pagination: Paginated };

/** Uma página de notificações. O sino usa a primeira página com poucas; a tela de notificações, páginas maiores. */
export function useNotifications(page: number, limit: number) {
  const params = { page, limit };
  return useQuery({
    queryKey: queryKeys.notificationList(params),
    queryFn: async () => (await api.get<NotificationsPage>("/notifications", { params })).data,
    placeholderData: keepPreviousData,
  });
}

/** Aplica uma alteração a todas as listas de notificações em cache (sino e página ficam iguais). */
function updateLists(queryClient: QueryClient, update: (data: NotificationsPage) => NotificationsPage) {
  queryClient.setQueriesData<NotificationsPage>({ queryKey: queryKeys.notifications }, (data) =>
    data ? update(data) : data
  );
}

const pageOf = (queryKey: readonly unknown[]) => (queryKey[2] as { page?: number } | undefined)?.page;

/**
 * Notificação recebida em tempo real: entra no topo das primeiras páginas e conta como não lida.
 * As outras páginas deslocam um item e são recarregadas quando voltarem a ser exibidas.
 */
export function addIncomingNotification(queryClient: QueryClient, notification: Notification) {
  queryClient.setQueriesData<NotificationsPage>(
    { queryKey: queryKeys.notifications, predicate: (query) => pageOf(query.queryKey) === 1 },
    (data) => {
      if (!data || data.notifications.some((n) => n.id === notification.id)) return data;
      const total = data.pagination.total + 1;
      return {
        notifications: [notification, ...data.notifications].slice(0, data.pagination.limit),
        unreadCount: data.unreadCount + (notification.read ? 0 : 1),
        pagination: { ...data.pagination, total, totalPages: Math.ceil(total / data.pagination.limit) },
      };
    }
  );
  queryClient.invalidateQueries({ queryKey: queryKeys.notifications, predicate: (query) => pageOf(query.queryKey) !== 1 });
}

export function useNotificationMutations() {
  const queryClient = useQueryClient();

  // Chamado só para notificações ainda não lidas: o contador cai um.
  const markRead = useMutation({
    mutationFn: (notificationId: string) => api.put(`/notifications/${notificationId}/read`),
    onSuccess: (_, notificationId) =>
      updateLists(queryClient, (data) => ({
        ...data,
        notifications: data.notifications.map((n) => (n.id === notificationId ? { ...n, read: true } : n)),
        unreadCount: Math.max(0, data.unreadCount - 1),
      })),
  });

  const markAllRead = useMutation({
    mutationFn: () => api.put("/notifications/read-all"),
    onSuccess: () =>
      updateLists(queryClient, (data) => ({
        ...data,
        notifications: data.notifications.map((n) => ({ ...n, read: true })),
        unreadCount: 0,
      })),
  });

  const remove = useMutation({
    mutationFn: (notification: Notification) => api.delete(`/notifications/${notification.id}`),
    onSuccess: (_, removed) => {
      updateLists(queryClient, (data) => ({
        ...data,
        notifications: data.notifications.filter((n) => n.id !== removed.id),
        unreadCount: removed.read ? data.unreadCount : Math.max(0, data.unreadCount - 1),
      }));
      // As páginas se reorganizam (o próximo item sobe e o total muda).
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
    },
  });

  return { markRead, markAllRead, remove };
}
