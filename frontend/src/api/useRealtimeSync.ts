import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useSocket, useSocketEvent } from "../context/useSocket";
import type { Conversation, Message, Notification } from "../types";
import { addMessageToCache, markSentAsRead } from "./messageQueries";
import { addIncomingNotification } from "./notificationQueries";
import { queryKeys } from "./queryClient";

/**
 * Leva os eventos do Socket.io para o cache do TanStack Query, num só lugar: as telas só leem o cache.
 * Montado uma vez, dentro do SocketProvider.
 */
export function useRealtimeSync() {
  const queryClient = useQueryClient();
  const socket = useSocket();

  useSocketEvent<Notification>("notification", (notification) => addIncomingNotification(queryClient, notification));

  useSocketEvent<Message>("new_message", (message) => addMessageToCache(queryClient, message.senderId, message));
  // Confirmação do que o próprio usuário enviou (inclusive de outra aba).
  useSocketEvent<Message>("message_sent", (message) => addMessageToCache(queryClient, message.receiverId, message));
  // A outra pessoa abriu a conversa: o que enviei para ela passa a constar como lido.
  useSocketEvent<{ userId: string; messageId?: string }>("messages_read", ({ userId, messageId }) =>
    markSentAsRead(queryClient, userId, messageId)
  );
  useSocketEvent<Conversation[]>("conversations_update", (conversations) =>
    queryClient.setQueryData(queryKeys.conversations, conversations)
  );

  // Recarrega o que pode ter chegado sem o socket: entre a primeira busca e a primeira conexão (o socket só fica
  // disponível depois de conectar) e enquanto a conexão esteve fora (cada reconexão).
  useEffect(() => {
    if (!socket) return;
    const resync = () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
      queryClient.invalidateQueries({ queryKey: queryKeys.messages });
    };
    resync();
    socket.on("connect", resync);
    return () => {
      socket.off("connect", resync);
    };
  }, [socket, queryClient]);
}
