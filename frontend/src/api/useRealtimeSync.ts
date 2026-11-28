import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useSocket, useSocketEvent } from "../context/useSocket";
import type { Conversation, Message, Notification } from "../types";
import { addMessageToCache } from "./messageQueries";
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
  useSocketEvent<Conversation[]>("conversations_update", (conversations) =>
    queryClient.setQueryData(queryKeys.conversations, conversations)
  );

  // Ao reconectar, recarrega o que pode ter chegado enquanto a conexão estava fora.
  useEffect(() => {
    if (!socket) return;
    const resync = () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
      queryClient.invalidateQueries({ queryKey: queryKeys.messages });
    };
    socket.on("connect", resync);
    return () => {
      socket.off("connect", resync);
    };
  }, [socket, queryClient]);
}
