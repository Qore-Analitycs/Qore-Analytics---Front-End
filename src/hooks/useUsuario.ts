import { useCallback, useEffect, useSyncExternalStore } from "react";
import type {
  AtualizarUsuario,
  CriarUsuario,
  FiltrosUsuario,
  ResumoPorCargo,
  Usuario,
} from "@/@types/usuario";
import {
  extrairMensagemErroUsuario,
  UsuarioService,
} from "@/services/usuarioService";
import { toastErro, toastSucesso } from "@/utils/toast";

export type UseUsuarioOptions = {
  carregarAutomaticamente?: boolean;
  buscarPerfilLogado?: boolean;
  tamanhoPagina?: number;
};

type EstadoStoreUsuario = {
  u: Usuario[];
  porCargo: ResumoPorCargo[];
  totalItens: number;
  pagina: number;
  tamanhoPagina: number;
  totalPaginas: number;
  me: Usuario | null;
  carregando: boolean;
  filtrosAtivos: FiltrosUsuario;
};

const ESTADO_INICIAL: EstadoStoreUsuario = {
  u: [],
  porCargo: [],
  totalItens: 0,
  pagina: 1,
  tamanhoPagina: 10,
  totalPaginas: 1,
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

const extrairMensagemErroApi = (error: unknown, fallback: string): string => {
  const axiosError = error as {
    response?: {
      data?: string | { mensagem?: string; message?: string; title?: string };
    };
  };
  const dataErro = axiosError?.response?.data;

  if (typeof dataErro === "string" && dataErro.trim()) {
    return dataErro;
  }

  if (dataErro && typeof dataErro === "object") {
    return dataErro.mensagem || dataErro.message || dataErro.title || fallback;
  }

  return fallback;
};

const normalizarOpcoes = (
  opcoes?: UseUsuarioOptions | boolean
): Required<UseUsuarioOptions> => {
  if (typeof opcoes === "boolean") {
    return {
      carregarAutomaticamente: true,
      buscarPerfilLogado: opcoes,
      tamanhoPagina: 10,
    };
  }

  return {
    carregarAutomaticamente: opcoes?.carregarAutomaticamente ?? true,
    buscarPerfilLogado: opcoes?.buscarPerfilLogado ?? false,
    tamanhoPagina: opcoes?.tamanhoPagina ?? 10,
  };
};

export function useUsuario(opcoes?: UseUsuarioOptions | boolean) {
  const { carregarAutomaticamente, buscarPerfilLogado, tamanhoPagina } =
    normalizarOpcoes(opcoes);

  const estado = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  const listarU = useCallback(
    async (filtros?: FiltrosUsuario, paginaAlvo?: number) => {
      const reqId = ++requestIdAtual;
      const paginaConsulta = paginaAlvo ?? filtros?.pagina ?? estadoStore.pagina;
      const tamanhoConsulta =
        filtros?.tamanhoPagina ?? tamanhoPagina ?? estadoStore.tamanhoPagina;

      atualizarStore({ carregando: true });
      try {
        const resposta = await UsuarioService.listar({
          ...filtros,
          pagina: paginaConsulta,
          tamanhoPagina: tamanhoConsulta,
        });

        if (reqId !== requestIdAtual) return [];

        atualizarStore({
          u: resposta.itens,
          porCargo: resposta.porCargo ?? [],
          totalItens: resposta.totalItens,
          pagina: resposta.paginaAtual,
          tamanhoPagina: tamanhoConsulta,
          totalPaginas: resposta.totalPaginas,
        });

        return resposta.itens;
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
    },
    [tamanhoPagina]
  );

  const buscarUsuarios = useCallback(
    async (novosFiltros: FiltrosUsuario) => {
      atualizarStore({ filtrosAtivos: novosFiltros, pagina: 1 });
      return await listarU(novosFiltros, 1);
    },
    [listarU]
  );

  const mudarPagina = useCallback(
    async (novaPagina: number) => {
      if (novaPagina < 1 || novaPagina > estadoStore.totalPaginas) return [];
      atualizarStore({ pagina: novaPagina });
      return await listarU(estadoStore.filtrosAtivos, novaPagina);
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
        await UsuarioService.cadastrar(dados);
        atualizarStore({ pagina: 1 });
        await listarU(estadoStore.filtrosAtivos, 1);
        toastSucesso("Cadastro de Usuário realizado com sucesso");
        return true;
      } catch (error) {
        console.error("Erro ao cadastrar usuário:", error);
        toastErro(extrairMensagemErroApi(error, "Erro ao cadastrar usuário"));
        return false;
      }
    },
    [listarU]
  );

  const atualizarU = useCallback(
    async (id: string, dados: AtualizarUsuario) => {
      try {
        await UsuarioService.atualizar(id, dados);
        await listarU(estadoStore.filtrosAtivos, estadoStore.pagina);
        toastSucesso("Perfil atualizado com sucesso!");
        return true;
      } catch (error: unknown) {
        console.error("Erro ao atualizar:", error);
        toastErro(extrairMensagemErroApi(error, "Erro ao atualizar perfil"));
        return false;
      }
    },
    [listarU]
  );

  const desativarU = useCallback(
    async (id: string): Promise<boolean> => {
      try {
        await UsuarioService.desativar(id);
        atualizarStore({
          u: estadoStore.u.map((item) =>
            item.id === id ? { ...item, ativo: false } : item
          ),
        });
        if (consumidoresAutoLoad > 0) {
          await listarU(estadoStore.filtrosAtivos, estadoStore.pagina);
        }
        toastSucesso("Usuário desativado com sucesso!");
        return true;
      } catch (error: unknown) {
        const mensagemApi = extrairMensagemErroUsuario(
          error,
          "Erro ao desativar usuário"
        );
        console.error("Erro ao desativar usuário:", error);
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
      void listarU(estadoStore.filtrosAtivos, 1);
    }

    return () => {
      consumidoresAutoLoad = Math.max(0, consumidoresAutoLoad - 1);
      if (consumidoresAutoLoad === 0) {
        atualizarStore({ filtrosAtivos: {}, pagina: 1 });
      }
    };
  }, [carregarAutomaticamente, listarU]);

  useEffect(() => {
    if (!buscarPerfilLogado) return;
    void getMe();
  }, [buscarPerfilLogado, getMe]);

  return {
    u: estado.u,
    porCargo: estado.porCargo,
    totalItens: estado.totalItens,
    pagina: estado.pagina,
    totalPaginas: estado.totalPaginas,
    carregando: estado.carregando,
    filtrosAtivos: estado.filtrosAtivos,
    cadastrarU,
    atualizarU,
    desativarU,
    me: estado.me,
    getMe,
    listarU,
    buscarUsuarios,
    mudarPagina,
  };
}