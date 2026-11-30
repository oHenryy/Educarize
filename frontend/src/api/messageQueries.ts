import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from "@tanstack/react-query";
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

/** Um trecho do histórico, em ordem cronológica. */
export type ConversationPage = { messages: Message[]; hasMore: boolean };
type ConversationCache = InfiniteData<ConversationPage, string | undefined>;

/**
 * Histórico com uma pessoa, em trechos de 50: o primeiro traz as mais recentes e cada `fetchNextPage` traz as
 * anteriores à mais antiga já carregada. `data` já vem como uma lista única, em ordem cronológica.
 * Abrir a conversa marca as recebidas como lidas.
 */
export function useConversation(partnerId: string) {
  const queryClient = useQueryClient();
  return useInfiniteQuery({
    queryKey: queryKeys.conversation(partnerId),
    queryFn: async ({ pageParam }) => {
      const { data } = await api.get<ConversationPage>(`/messages/conversations/${partnerId}`, {
        params: { before: pageParam },
      });
      // O próprio GET marca as mensagens recebidas como lidas no servidor.
      if (!pageParam) clearUnread(queryClient, partnerId);
      return { messages: data.messages, hasMore: data.hasMore };
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => (page.hasMore ? page.messages[0]?.id : undefined),
    // Os trechos estão do mais recente para o mais antigo; a tela quer tudo em ordem cronológica.
    select: (data) => [...data.pages].reverse().flatMap((page) => page.messages),
  });
}

/** Aplica uma alteração às mensagens de todos os trechos carregados de uma conversa. */
function updateConversation(queryClient: QueryClient, partnerId: string, update: (messages: Message[]) => Message[]) {
  queryClient.setQueryData<ConversationCache>(queryKeys.conversation(partnerId), (data) =>
    data && { ...data, pages: data.pages.map((page) => ({ ...page, messages: update(page.messages) })) }
  );
}

/**
 * Mensagem nova (enviada ou recebida) entra no fim do trecho mais recente da conversa em cache, sem repetir.
 * A lista de conversas muda de ordem e de prévia: é recarregada.
 */
export function addMessageToCache(queryClient: QueryClient, partnerId: string, message: Message) {
  queryClient.setQueryData<ConversationCache>(queryKeys.conversation(partnerId), (data) => {
    if (!data || data.pages.some((page) => page.messages.some((m) => m.id === message.id))) return data;
    const [newest, ...older] = data.pages;
    return { ...data, pages: [{ ...newest, messages: [...newest.messages, message] }, ...older] };
  });
  queryClient.invalidateQueries({ queryKey: queryKeys.conversations });
}

/** A outra pessoa leu o que enviei para ela (todas as mensagens ou só `messageId`): o ✓✓ aparece na hora. */
export function markSentAsRead(queryClient: QueryClient, readerId: string, messageId?: string) {
  updateConversation(queryClient, readerId, (messages) =>
    messages.map((m) => (m.receiverId === readerId && (!messageId || m.id === messageId) ? { ...m, read: true } : m))
  );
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
