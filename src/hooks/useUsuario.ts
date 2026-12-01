import { useCallback, useEffect, useSyncExternalStore } from "react";
import type {
  AtualizarUsuario,
  CriarUsuario,
  FiltrosUsuario,
  Usuario,
} from "@/@types/usuario";
import { UsuarioService } from "@/services/usuarioService";
import { toastErro, toastSucesso } from "@/utils/toast";

export type UseUsuarioOptions = {
  carregarAutomaticamente?: boolean;
  buscarPerfilLogado?: boolean;
};

type EstadoStoreUsuario = {
  u: Usuario[];
  me: Usuario | null;
  carregando: boolean;
  filtrosAtivos: FiltrosUsuario;
};

const ESTADO_INICIAL: EstadoStoreUsuario = {
  u: [],
  me: null,
  carregando: false,
  filtrosAtivos: {},
};

let estadoStore: EstadoStoreUsuario = ESTADO_INICIAL;
let requestIdAtual = 0;
let consumidoresAutoLoad = 0;
const listeners = new Set<() => void>();

const emitirMudanca = () => {
  listeners.forEach((listener) => listener());
};

const atualizarStore = (parcial: Partial<EstadoStoreUsuario>) => {
  estadoStore = {
    ...estadoStore,
    ...parcial,
  };
  emitirMudanca();
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const getSnapshot = () => estadoStore;
const getServerSnapshot = () => ESTADO_INICIAL;

const normalizarOpcoes = (
  opcoes?: UseUsuarioOptions | boolean
): Required<UseUsuarioOptions> => {
  if (typeof opcoes === "boolean") {
    return {
      carregarAutomaticamente: true,
      buscarPerfilLogado: opcoes,
    };
  }

  return {
    carregarAutomaticamente: opcoes?.carregarAutomaticamente ?? true,
    buscarPerfilLogado: opcoes?.buscarPerfilLogado ?? false,
  };
};

export function useUsuario(opcoes?: UseUsuarioOptions | boolean) {
  const { carregarAutomaticamente, buscarPerfilLogado } =
    normalizarOpcoes(opcoes);

  const estado = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  const listarU = useCallback(async (filtros?: FiltrosUsuario) => {
    const reqId = ++requestIdAtual;

    atualizarStore({ carregando: true });
    try {
      const dados = await UsuarioService.listar(filtros);

      if (reqId !== requestIdAtual) return [];

      atualizarStore({ u: dados });
      return dados;
    } catch (error) {
      if (reqId !== requestIdAtual) return [];
      console.error("Erro ao listar usuários:", error);
      toastErro("Erro ao listar usuários");
      return [];
    } finally {
      if (reqId === requestIdAtual) {
        atualizarStore({ carregando: false });
      }
    }
  }, []);

  const buscarUsuarios = useCallback(
    async (novosFiltros: FiltrosUsuario) => {
      atualizarStore({ filtrosAtivos: novosFiltros });
      return await listarU(novosFiltros);
    },
    [listarU]
  );

  const getMe = useCallback(async () => {
    try {
      const dados = await UsuarioService.getMe();
      atualizarStore({ me: dados });
      return dados;
    } catch (error) {
      console.error(error);
      toastErro("Erro ao buscar usuário logado");
      return null;
    }
  }, []);

  const cadastrarU = useCallback(
    async (dados: CriarUsuario) => {
      try {
        const novoU = await UsuarioService.cadastrar(dados);

        if (Object.keys(estadoStore.filtrosAtivos).length > 0) {
          await listarU(estadoStore.filtrosAtivos);
        } else {
          atualizarStore({ u: [novoU, ...estadoStore.u] });
        }

        return novoU;
      } catch (error) {
        console.error("Erro ao cadastrar usuário:", error);
        toastErro("Erro ao cadastrar usuário");
        return;
      }
    },
    [listarU]
  );

  const atualizarU = useCallback(
    async (id: string, dados: AtualizarUsuario) => {
      try {
        await UsuarioService.atualizar(id, dados);

        await listarU(estadoStore.filtrosAtivos);

        toastSucesso("Perfil atualizado com sucesso!");

        return true;
      } catch (error: unknown) {
        const axiosError = error as {
          response?: {
            data?: string | { message?: string; title?: string };
          };
        };
        console.error(
          "Erro ao atualizar:",
          axiosError.response?.data || error
        );

        const dataErro = axiosError.response?.data;
        const mensagemApi =
          typeof dataErro === "string"
            ? dataErro
            : dataErro?.message ||
            dataErro?.title ||
            "Erro ao atualizar perfil";

        toastErro(mensagemApi);

        return false;
      }
    },
    [listarU]
  );

  useEffect(() => {
    if (!carregarAutomaticamente) return;

    consumidoresAutoLoad += 1;
    if (consumidoresAutoLoad === 1) {
      void listarU(estadoStore.filtrosAtivos);
    }

    return () => {
      consumidoresAutoLoad = Math.max(0, consumidoresAutoLoad - 1);
      if (consumidoresAutoLoad === 0) {
        atualizarStore({ filtrosAtivos: {} });
      }
    };
  }, [carregarAutomaticamente, listarU]);

  useEffect(() => {
    if (!buscarPerfilLogado) return;
    void getMe();
  }, [buscarPerfilLogado, getMe]);

  return {
    u: estado.u,
    carregando: estado.carregando,
    filtrosAtivos: estado.filtrosAtivos,
    cadastrarU,
    atualizarU,
    me: estado.me,
    getMe,
    listarU,
    buscarUsuarios,
  };
}
