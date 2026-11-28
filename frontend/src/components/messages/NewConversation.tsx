import { useState } from "react";
import { useChatUserSearch, type ChatPartner } from "../../api/messageQueries";
import { ROLE_LABELS, labelOf } from "../../utils/labels";
import { useDebouncedValue } from "../../utils/useDebouncedValue";
import { UserAvatar } from "./UserAvatar";

/** Busca no servidor (limitada) de alguém para conversar, em vez de carregar todos os usuários. */
export function NewConversation({ onPick }: { onPick: (partner: ChatPartner) => void }) {
  const [search, setSearch] = useState("");
  const usersQuery = useChatUserSearch(useDebouncedValue(search.trim()));
  const users = usersQuery.data ?? [];

  return (
    <div className="user-select-dropdown">
      <input
        type="text"
        placeholder="Buscar usuário..."
        aria-label="Buscar usuário"
        className="user-search-input"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        autoFocus
      />
      <div className="user-list">
        {usersQuery.isPending ? (
          <p className="muted" style={{ padding: "8px 12px" }}>
            Buscando...
          </p>
        ) : users.length === 0 ? (
          <p className="muted" style={{ padding: "8px 12px" }}>
            Nenhum usuário encontrado
          </p>
        ) : (
          users.map((user) => (
            <button key={user.id} onClick={() => onPick(user)} className="user-item">
              <UserAvatar user={user} className="user-avatar" />
              <div className="user-info">
                <strong>{user.name}</strong>
                <small>{user.email || labelOf(ROLE_LABELS, user.role)}</small>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
