import { useCallback, useEffect, useRef, useState } from "react";
import { useSocket, useSocketEvent } from "../../context/useSocket";
import type { Message } from "../../types";

/** Sem digitar por esse tempo, avisa que parou. */
const STOP_AFTER_MS = 3000;
/** Enquanto digita, repete o aviso nesse intervalo (mantém o indicador vivo do outro lado). */
const REPEAT_EVERY_MS = 2000;
/** Sem aviso por esse tempo, o indicador some sozinho (ex.: a outra pessoa fechou a aba no meio da digitação). */
const HIDE_AFTER_MS = 5000;

/**
 * "Fulano está digitando..." nos dois sentidos de uma conversa:
 * - `partnerTyping`: a outra pessoa está digitando;
 * - `notifyTyping`: chamado a cada tecla; avisa o início (repetindo a cada 2 s) e o fim após 3 s sem digitar.
 */
export function useTypingIndicator(partnerId: string) {
  const socket = useSocket();
  const [partnerTyping, setPartnerTyping] = useState(false);
  const lastStartSentRef = useRef(0);
  const stopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showPartnerTyping = (typing: boolean) => {
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    setPartnerTyping(typing);
    if (typing) hideTimerRef.current = setTimeout(() => setPartnerTyping(false), HIDE_AFTER_MS);
  };

  useSocketEvent<{ userId: string; typing: boolean }>("user_typing", (data) => {
    if (data.userId === partnerId) showPartnerTyping(data.typing);
  });
  // A mensagem chegou: a pessoa terminou de digitar.
  useSocketEvent<Message>("new_message", (message) => {
    if (message.senderId === partnerId) showPartnerTyping(false);
  });

  const stopTyping = useCallback(() => {
    if (stopTimerRef.current) clearTimeout(stopTimerRef.current);
    if (!lastStartSentRef.current) return;
    lastStartSentRef.current = 0;
    socket?.emit("typing_stop", { receiverId: partnerId });
  }, [socket, partnerId]);

  const notifyTyping = () => {
    if (!socket) return;
    const now = Date.now();
    if (now - lastStartSentRef.current >= REPEAT_EVERY_MS) {
      lastStartSentRef.current = now;
      socket.emit("typing_start", { receiverId: partnerId });
    }
    if (stopTimerRef.current) clearTimeout(stopTimerRef.current);
    stopTimerRef.current = setTimeout(stopTyping, STOP_AFTER_MS);
  };

  // Trocar de conversa ou sair da tela encerra o aviso.
  useEffect(() => stopTyping, [stopTyping]);
  useEffect(
    () => () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    },
    []
  );

  return { partnerTyping, notifyTyping, stopTyping };
}
