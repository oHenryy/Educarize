import type { Conversation } from "../../types";
import { formatShortDate } from "../../utils/date";
import { UserAvatar } from "./UserAvatar";

const PREVIEW_LENGTH = 50;

const preview = (content: string) =>
  content.length > PREVIEW_LENGTH ? `${content.substring(0, PREVIEW_LENGTH)}...` : content;

export function ConversationList({
  conversations,
  selectedId,
  onSelect,
}: {
  conversations: Conversation[];
  selectedId?: string;
  onSelect: (conversation: Conversation) => void;
}) {
  if (conversations.length === 0) {
    return (
      <p className="muted" style={{ padding: "20px", textAlign: "center" }}>
        Nenhuma conversa ainda. Comece uma nova conversa!
      </p>
    );
  }

  return (
    <>
      {conversations.map((conversation) => (
        <button
          key={conversation.userId}
          onClick={() => onSelect(conversation)}
          className={`conversation-item ${selectedId === conversation.userId ? "active" : ""}`}
        >
          <UserAvatar user={conversation.user} className="conversation-avatar">
            {conversation.unreadCount > 0 && <span className="unread-badge">{conversation.unreadCount}</span>}
          </UserAvatar>
          <div className="conversation-info">
            <div className="conversation-header">
              <strong>{conversation.user.name}</strong>
              <span className="conversation-time">{formatShortDate(conversation.lastMessage.createdAt)}</span>
            </div>
            <p className="conversation-preview">{preview(conversation.lastMessage.content)}</p>
          </div>
        </button>
      ))}
    </>
  );
}
