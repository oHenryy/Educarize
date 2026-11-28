import { useState } from "react";
import { getErrorMessage } from "../api/client";
import { useConversations, type ChatPartner } from "../api/messageQueries";
import { ChatPanel } from "../components/messages/ChatPanel";
import { ConversationList } from "../components/messages/ConversationList";
import { NewConversation } from "../components/messages/NewConversation";

export default function MessagesPage() {
  const conversationsQuery = useConversations();
  const [partner, setPartner] = useState<ChatPartner | null>(null);
  const [picking, setPicking] = useState(false);

  if (conversationsQuery.isPending) return <div className="loading">Carregando mensagens...</div>;
  if (conversationsQuery.isError) {
    return <div className="error">{getErrorMessage(conversationsQuery.error, "Erro ao carregar conversas")}</div>;
  }

  return (
    <div className="messages-page">
      <div className="messages-container">
        <div className="conversations-sidebar">
          <div className="sidebar-header">
            <h2>Mensagens</h2>
            <button onClick={() => setPicking(!picking)} className="btn-primary btn-small" title="Nova conversa">
              +
            </button>
          </div>

          {picking && (
            <NewConversation
              onPick={(picked) => {
                setPartner(picked);
                setPicking(false);
              }}
            />
          )}

          <div className="conversations-list">
            <ConversationList
              conversations={conversationsQuery.data}
              selectedId={partner?.id}
              onSelect={(conversation) => setPartner(conversation.user)}
            />
          </div>
        </div>

        <div className="chat-area">
          {/* A chave recria o painel ao trocar de conversa (rascunho e "digitando" são de cada uma). */}
          {partner ? (
            <ChatPanel key={partner.id} partner={partner} />
          ) : (
            <div className="no-conversation-selected">
              <p>Selecione uma conversa ou inicie uma nova</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
