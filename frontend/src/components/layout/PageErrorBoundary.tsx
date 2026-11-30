import { Component, type ErrorInfo, type ReactNode } from "react";

const RELOAD_KEY = "educarize_chunk_reload_at";
const RELOAD_COOLDOWN_MS = 10_000;

/** Falha ao baixar o arquivo de uma página (ex.: depois de um deploy, o arquivo antigo não existe mais). */
function isChunkLoadError(error: Error) {
  return /dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(
    error.message
  );
}

/** Recarrega a página uma vez para buscar a versão nova; se falhar de novo logo em seguida, mostra o erro. */
function reloadOnce(): boolean {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) ?? 0);
    if (Date.now() - last < RELOAD_COOLDOWN_MS) return false;
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}

type Props = { children: ReactNode; /** Muda a cada navegação: sair da tela com erro limpa o erro. */ resetKey: string };
type State = { error: Error | null };

/** Um erro numa tela mostra um aviso no lugar dela, em vez de deixar o app inteiro em branco; o menu continua. */
export class PageErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (isChunkLoadError(error) && reloadOnce()) return;
    console.error("Erro ao exibir a página:", error, info.componentStack);
  }

  componentDidUpdate(previous: Props) {
    if (previous.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="page-error" role="alert">
        <h2>Algo deu errado nesta tela</h2>
        <p className="muted">Tente recarregar a página. Se o problema continuar, volte mais tarde.</p>
        <button type="button" className="btn-primary" onClick={() => window.location.reload()}>
          Recarregar a página
        </button>
      </div>
    );
  }
}
