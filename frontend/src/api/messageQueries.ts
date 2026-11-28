import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { api } from "./client";
import { queryKeys } from "./queryClient";
import type { Conversation, Message, User } from "../types";

/** Com quem a conversa aberta acontece (o e-mail só vem para administradores). */
export type ChatPartner = Pick<User, "id" | "name" | "avatarUrl"> & { email?: string };
/** Resultado da busca de pessoas para conversar. */
export type ChatUser = ChatPartner & { role: string };

export function useConversations() {
  return useQuery({
    queryKey: queryKeys.conversations,
    queryFn: async () => (await api.get<Conversation[]>("/messages/conversations")).data,
  });
}

/** Zera o contador de não lidas de uma conversa na lista em cache. */
function clearUnread(queryClient: QueryClient, partnerId: string) {
  queryClient.setQueryData<Conversation[]>(queryKeys.conversations, (list) =>
    list?.map((conversation) => (conversation.userId === partnerId ? { ...conversation, unreadCount: 0 } : conversation))
  );
}

/** Histórico com uma pessoa (as 50 mensagens mais recentes). Abrir a conversa marca as recebidas como lidas. */
export function useConversation(partnerId: string) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: queryKeys.conversation(partnerId),
    queryFn: async () => {
      const { data } = await api.get<{ messages: Message[] }>(`/messages/conversations/${partnerId}`);
      // O próprio GET marca as mensagens recebidas como lidas no servidor.
      clearUnread(queryClient, partnerId);
      return data.messages;
    },
  });
}

/**
 * Mensagem nova (enviada ou recebida) entra no histórico em cache daquela conversa, sem repetir.
 * A lista de conversas muda de ordem e de prévia: é recarregada.
 */
export function addMessageToCache(queryClient: QueryClient, partnerId: string, message: Message) {
  queryClient.setQueryData<Message[]>(queryKeys.conversation(partnerId), (messages) =>
    messages && !messages.some((m) => m.id === message.id) ? [...messages, message] : messages
  );
  queryClient.invalidateQueries({ queryKey: queryKeys.conversations });
}

export function useSendMessage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: { receiverId: string; content: string }) => (await api.post<Message>("/messages", body)).data,
    onSuccess: (message) => addMessageToCache(queryClient, message.receiverId, message),
  });
}

/** Chamado quando chega mensagem na conversa que está aberta na tela. */
export function useMarkConversationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (partnerId: string) => api.put(`/messages/conversations/${partnerId}/read`),
    onSuccess: (_, partnerId) => {
      clearUnread(queryClient, partnerId);
      // Uma recarga da lista pode ter saído antes da marcação: busca de novo, já com a conversa lida.
      queryClient.invalidateQueries({ queryKey: queryKeys.conversations });
    },
  });
}

/** Busca de pessoas para iniciar conversa (o servidor já exclui o próprio usuário). */
export function useChatUserSearch(search: string) {
  return useQuery({
    queryKey: queryKeys.chatUsers(search),
    queryFn: async () =>
      (await api.get<ChatUser[]>("/auth/users", { params: { search: search || undefined, limit: 20 } })).data,
    placeholderData: keepPreviousData,
  });
}
