import { useCallback, useEffect, useRef, useState } from "react";
import { useSocket, useSocketEvent } from "../../context/useSocket";
import type { Message } from "../../types";

const STOP_AFTER_MS = 3000;

/**
 * "Fulano está digitando..." nos dois sentidos de uma conversa:
 * - `partnerTyping`: a outra pessoa está digitando;
 * - `notifyTyping`: chamado a cada tecla; avisa o início uma vez e o fim após 3 s sem digitar.
 */
export function useTypingIndicator(partnerId: string) {
  const socket = useSocket();
  const [partnerTyping, setPartnerTyping] = useState(false);
  const typingRef = useRef(false);
  const stopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useSocketEvent<{ userId: string; typing: boolean }>("user_typing", (data) => {
    if (data.userId === partnerId) setPartnerTyping(data.typing);
  });
  // A mensagem chegou: a pessoa terminou de digitar.
  useSocketEvent<Message>("new_message", (message) => {
    if (message.senderId === partnerId) setPartnerTyping(false);
  });

  const stopTyping = useCallback(() => {
    if (stopTimerRef.current) clearTimeout(stopTimerRef.current);
    if (!typingRef.current) return;
    typingRef.current = false;
    socket?.emit("typing_stop", { receiverId: partnerId });
  }, [socket, partnerId]);

  const notifyTyping = () => {
    if (!socket) return;
    if (!typingRef.current) {
      typingRef.current = true;
      socket.emit("typing_start", { receiverId: partnerId });
    }
    if (stopTimerRef.current) clearTimeout(stopTimerRef.current);
    stopTimerRef.current = setTimeout(stopTyping, STOP_AFTER_MS);
  };

  // Trocar de conversa ou sair da tela encerra o aviso.
  useEffect(() => stopTyping, [stopTyping]);

  return { partnerTyping, notifyTyping, stopTyping };
}
