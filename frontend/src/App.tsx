import "./App.css";
import { useRealtimeSync } from "./api/useRealtimeSync";
import { Layout } from "./components/layout/Layout";
import { AuthProvider } from "./context/AuthContext";
import { SocketProvider } from "./context/SocketContext";
import { ToastProvider } from "./context/ToastContext";
import { AppRoutes } from "./routes/AppRoutes";

/** Eventos do socket atualizam o cache das consultas (notificações e mensagens). */
function RealtimeSync() {
  useRealtimeSync();
  return null;
}

/** Provedores (sessão, tempo real, avisos), o layout com o menu e as rotas. */
export default function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <RealtimeSync />
        <ToastProvider>
          <Layout>
            <AppRoutes />
          </Layout>
        </ToastProvider>
      </SocketProvider>
    </AuthProvider>
  );
}
