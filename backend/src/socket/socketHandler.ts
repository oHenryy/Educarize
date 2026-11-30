import { Server as SocketServer, Socket } from "socket.io";
import { parse as parseCookie } from "cookie";
import { resolveUser } from "../middleware/authMiddleware";
import { ACCESS_COOKIE } from "../utils/authCookies";
import { MessageService } from "../services/messageService";
import { z } from "zod";
import { sendMessageBody } from "../validation/schemas";
import { id } from "../validation/shared/content";
import { toHttpResponse } from "../utils/httpError";
import { setRealtimeServer } from "./realtime";

interface AuthenticatedSocket extends Socket {
  userId?: string;
  userRole?: string;
}

export function setupSocketIO(io: SocketServer) {
  const messageService = new MessageService();
  setRealtimeServer(io);

  // O navegador envia o cookie httpOnly da sessão no handshake (withCredentials no cliente).
  io.use(async (socket: AuthenticatedSocket, next) => {
    const cookies = parseCookie(socket.handshake.headers.cookie || "");
    const result = await resolveUser(cookies[ACCESS_COOKIE]);
    if ("error" in result) {
      return next(new Error(result.error === "expired" ? "Sessão expirada" : "Não autenticado"));
    }
    socket.userId = result.user.userId;
    socket.userRole = result.user.role;
    next();
  });

  io.on("connection", (socket: AuthenticatedSocket) => {
    const userId = socket.userId!;

    socket.join(`user:${userId}`);

    socket.on("disconnect", () => {
      console.log(`Usuário ${userId} desconectado`);
    });

    /**
     * Registra um evento do cliente com os dados validados por zod. Dados inválidos (ou ausentes) viram um evento
     * "error" para o cliente, e falhas do handler nunca escapam: um erro solto aqui derrubaria o processo.
     */
    const handle = <T>(event: string, schema: z.ZodType<T>, handler: (data: T) => Promise<void> | void) => {
      socket.on(event, async (raw: unknown) => {
        // `socket.emit("evento")` chega sem dados: sem um objeto, nem chega ao schema.
        const parsed = raw !== null && typeof raw === "object" ? schema.safeParse(raw) : null;
        if (!parsed) {
          socket.emit("error", { message: "Dados inválidos" });
          return;
        }
        if (!parsed.success) {
          socket.emit("error", { message: parsed.error.issues[0]?.message || "Dados inválidos" });
          return;
        }
        try {
          await handler(parsed.data);
        } catch (error) {
          socket.emit("error", { message: toHttpResponse(error).body.error });
        }
      });
    };

    handle("send_message", sendMessageBody, async ({ receiverId, content }) => {
      // "new_message" (destinatário) e "message_sent" (remetente) são emitidos pelo próprio MessageService.
      await messageService.sendMessage(userId, receiverId, content);

      const unreadCount = await messageService.getUnreadCount(receiverId);
      io.to(`user:${receiverId}`).emit("unread_count_update", { count: unreadCount });

      const conversations = await messageService.getConversations(receiverId);
      io.to(`user:${receiverId}`).emit("conversations_update", conversations);
    });

    handle("mark_as_read", z.object({ messageId: id }), async ({ messageId }) => {
      await messageService.markAsRead(messageId, userId);
      socket.emit("message_read", { messageId });
    });

    handle("mark_conversation_as_read", z.object({ userId: id }), async (data) => {
      await messageService.markConversationAsRead(userId, data.userId);
      socket.emit("conversations_update", await messageService.getConversations(userId));
    });

    const typingPayload = z.object({ receiverId: id });
    handle("typing_start", typingPayload, ({ receiverId }) => {
      io.to(`user:${receiverId}`).emit("user_typing", { userId, typing: true });
    });
    handle("typing_stop", typingPayload, ({ receiverId }) => {
      io.to(`user:${receiverId}`).emit("user_typing", { userId, typing: false });
    });
  });
}

