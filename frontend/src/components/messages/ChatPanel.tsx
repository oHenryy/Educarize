import { useEffect, useRef, useState, type FormEvent } from "react";
import { getErrorMessage } from "../../api/client";
import {
  useConversation,
  useMarkConversationRead,
  useSendMessage,
  type ChatPartner,
} from "../../api/messageQueries";
import { useAuth } from "../../context/useAuth";
import { useSocketEvent } from "../../context/useSocket";
import { useToast } from "../../context/useToast";
import type { Message } from "../../types";
import { formatShortDateTime } from "../../utils/date";
import { UserAvatar } from "./UserAvatar";
import { useTypingIndicator } from "./useTypingIndicator";

/** Limite do backend (sendMessageBody). */
const MAX_LENGTH = 5000;

/** Conversa aberta. As mensagens novas chegam pelo cache (ver useRealtimeSync). */
export function ChatPanel({ partner }: { partner: ChatPartner }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const messagesQuery = useConversation(partner.id);
  const send = useSendMessage();
  const markRead = useMarkConversationRead();
  const { partnerTyping, notifyTyping, stopTyping } = useTypingIndicator(partner.id);
  const [draft, setDraft] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messagesQuery.data]);

  // Mensagem recebida com a conversa aberta já foi vista.
  useSocketEvent<Message>("new_message", (message) => {
    if (message.senderId === partner.id) markRead.mutate(partner.id);
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const content = draft.trim();
    if (!content || send.isPending) return;
    stopTyping();
    send.mutate(
      { receiverId: partner.id, content },
      {
        // Só limpa o campo se nada foi digitado enquanto a mensagem ia; num erro, o texto fica para reenviar.
        onSuccess: () => setDraft((current) => (current.trim() === content ? "" : current)),
        onError: (err) => showToast(getErrorMessage(err, "Erro ao enviar mensagem"), "error"),
      }
    );
  };

  const messages = messagesQuery.data ?? [];

  return (
    <>
      <div className="chat-header">
        <div className="chat-user-info">
          <UserAvatar user={partner} className="chat-avatar" />
          <div>
            <strong>{partner.name}</strong>
            {partner.email && <small>{partner.email}</small>}
          </div>
        </div>
      </div>

      <div className="messages-list">
        {messagesQuery.isPending ? (
          <div className="loading">Carregando mensagens...</div>
        ) : messagesQuery.isError ? (
          <div className="error">{getErrorMessage(messagesQuery.error, "Erro ao carregar mensagens")}</div>
        ) : messages.length === 0 ? (
          <div className="empty-messages">
            <p>Nenhuma mensagem ainda. Comece a conversa!</p>
          </div>
        ) : (
          messages.map((message) => {
            const isOwn = message.senderId === user?.id;
            return (
              <div key={message.id} className={`message-item ${isOwn ? "own" : "other"}`}>
                {!isOwn && <UserAvatar user={message.sender} className="message-avatar" />}
                <div className="message-content">
                  {!isOwn && <div className="message-sender">{message.sender.name}</div>}
                  <div className="message-bubble">{message.content}</div>
                  <div className="message-time">
                    {formatShortDateTime(message.createdAt)}
                    {isOwn && message.read && <span className="read-indicator">✓✓</span>}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>

      {partnerTyping && (
        <div className="typing-indicator">
          <span>{partner.name} está digitando...</span>
        </div>
      )}
      <form onSubmit={handleSubmit} className="message-input-form">
        <input
          type="text"
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            notifyTyping();
          }}
          placeholder="Digite sua mensagem..."
          aria-label={`Mensagem para ${partner.name}`}
          className="message-input"
          maxLength={MAX_LENGTH}
        />
        <button type="submit" className="btn-primary" disabled={send.isPending || !draft.trim()}>
          {send.isPending ? "Enviando..." : "Enviar"}
        </button>
      </form>
    </>
  );
}
