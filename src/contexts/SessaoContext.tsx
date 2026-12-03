import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from "react";
import axios from "axios";
import { useRouter } from "next/router";
import secureLocalStorage from "react-secure-storage";
import { UsuarioService } from "@/services/usuarioService";
import {
  EVENTO_SESSAO_ATUALIZADA,
  extrairCargoDeUsuario,
  normalizarTextoCargo,
  tokenJwtExpirado,
  type PerfilUsuario,
} from "@/services/permissoes";

export interface UsuarioSessao {
  id: string;
  nome: string;
  email: string;
  cargoTexto: string;
  perfil: PerfilUsuario | null;
  pathFoto: string | null;
}

interface EstadoSessao {
  usuario: UsuarioSessao | null;
  perfil: PerfilUsuario | null;
  autenticado: boolean;
  carregando: boolean;
  tokenAtual: string | null;
}

interface SessaoContextValue extends EstadoSessao {
  atualizarSessao: () => Promise<UsuarioSessao | null>;
  limparSessao: () => void;
}

const ESTADO_INICIAL: EstadoSessao = {
  usuario: null,
  perfil: null,
  autenticado: false,
  carregando: true,
  tokenAtual: null,
};

let estadoStore: EstadoSessao = ESTADO_INICIAL;
let requisicaoIdAtual = 0;
let tokenEmUsoAtual: string | null = null;
const listeners = new Set<() => void>();

function emitirMudancaStore(): void {
  listeners.forEach((listener) => listener());
}

function definirEstadoStore(proximo: EstadoSessao): void {
  estadoStore = proximo;
  emitirMudancaStore();
}

function subscribeStore(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshotStore(): EstadoSessao {
  return estadoStore;
}

function getServerSnapshotStore(): EstadoSessao {
  return ESTADO_INICIAL;
}

function lerTokenArmazenado(): string | null {
  if (typeof window === "undefined") return null;
  const valor = secureLocalStorage.getItem("Token");
  return typeof valor === "string" && valor.trim() ? valor.trim() : null;
}

function mapearRespostaMe(dados: unknown): UsuarioSessao | null {
  if (!dados || typeof dados !== "object") return null;
  const registro = dados as Record<string, unknown>;

  const perfil = extrairCargoDeUsuario(registro);
  const cargoBruto =
    registro.cargo ??
    registro.Cargo ??
    registro.perfil ??
    registro.Perfil;
  const cargoTexto = normalizarTextoCargo(cargoBruto) || perfil || "";

  const fotoBruta = registro.pathFoto ?? registro.PathFoto;
  const pathFoto =
    typeof fotoBruta === "string" && fotoBruta.trim() ? fotoBruta.trim() : null;

  return {
    id: String(registro.id ?? registro.Id ?? "").trim(),
    nome: String(registro.nome ?? registro.Nome ?? "").trim(),
    email: String(registro.email ?? registro.Email ?? "").trim(),
    cargoTexto,
    perfil,
    pathFoto,
  };
}

function limparSessaoStore(): void {
  requisicaoIdAtual += 1;
  tokenEmUsoAtual = null;
  definirEstadoStore({
    usuario: null,
    perfil: null,
    autenticado: false,
    carregando: false,
    tokenAtual: null,
  });
}

async function carregarSessaoPorToken(
  forcarReload = false
): Promise<UsuarioSessao | null> {
  const token = lerTokenArmazenado();

  if (!token || tokenJwtExpirado(token)) {
    if (token) {
      secureLocalStorage.removeItem("Token");
    }
    limparSessaoStore();
    return null;
  }

  if (
    !forcarReload &&
    tokenEmUsoAtual === token &&
    !estadoStore.carregando &&
    estadoStore.autenticado
  ) {
    return estadoStore.usuario;
  }

  const reqId = ++requisicaoIdAtual;
  tokenEmUsoAtual = token;
  definirEstadoStore({
    ...estadoStore,
    carregando: true,
    tokenAtual: token,
  });

  try {
    const resposta = await UsuarioService.getMe();
    if (requisicaoIdAtual !== reqId) {
      return null;
    }

    const usuarioMapeado = mapearRespostaMe(resposta);
    if (!usuarioMapeado || !usuarioMapeado.perfil) {
      definirEstadoStore({
        usuario: usuarioMapeado,
        perfil: null,
        autenticado: false,
        carregando: false,
        tokenAtual: token,
      });
      return null;
    }

    definirEstadoStore({
      usuario: usuarioMapeado,
      perfil: usuarioMapeado.perfil,
      autenticado: true,
      carregando: false,
      tokenAtual: token,
    });

    return usuarioMapeado;
  } catch (error) {
    if (requisicaoIdAtual !== reqId) {
      return null;
    }

    const status = axios.isAxiosError(error)
      ? error.response?.status
      : undefined;
    if (status === 401 || status === 403) {
      secureLocalStorage.removeItem("Token");
    }

    tokenEmUsoAtual = null;
    definirEstadoStore({
      usuario: null,
      perfil: null,
      autenticado: false,
      carregando: false,
      tokenAtual: null,
    });
    return null;
  }
}

const SessaoContext = createContext<SessaoContextValue | null>(null);

export function SessaoProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const estado = useSyncExternalStore(
    subscribeStore,
    getSnapshotStore,
    getServerSnapshotStore
  );

  const atualizarSessao = useCallback(
    () => carregarSessaoPorToken(true),
    []
  );

  const limparSessao = useCallback(() => {
    limparSessaoStore();
  }, []);

  useEffect(() => {
    void carregarSessaoPorToken(false);
  }, []);

  useEffect(() => {
    const sincronizarPorEvento = () => {
      void carregarSessaoPorToken(true);
    };

    window.addEventListener(EVENTO_SESSAO_ATUALIZADA, sincronizarPorEvento);
    window.addEventListener("storage", sincronizarPorEvento);

    return () => {
      window.removeEventListener(EVENTO_SESSAO_ATUALIZADA, sincronizarPorEvento);
      window.removeEventListener("storage", sincronizarPorEvento);
    };
  }, []);

  useEffect(() => {
    const token = lerTokenArmazenado();
    if (!token) {
      if (estadoStore.autenticado || estadoStore.carregando) {
        limparSessaoStore();
      }
      return;
    }

    if (token !== tokenEmUsoAtual) {
      void carregarSessaoPorToken(true);
    }
  }, [router.pathname]);

  const valor = useMemo<SessaoContextValue>(
    () => ({
      ...estado,
      atualizarSessao,
      limparSessao,
    }),
    [estado, atualizarSessao, limparSessao]
  );

  return (
    <SessaoContext.Provider value={valor}>{children}</SessaoContext.Provider>
  );
}

export function useSessaoUsuario(): SessaoContextValue {
  const contexto = useContext(SessaoContext);
  if (!contexto) {
    throw new Error(
      "useSessaoUsuario deve ser utilizado dentro de SessaoProvider."
    );
  }
  return contexto;
}
