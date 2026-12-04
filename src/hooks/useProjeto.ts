import { useCallback, useEffect, useSyncExternalStore } from "react";
import type { CriarProjeto, FiltrosProjeto, Projeto } from "@/@types/projeto";
import {
  extrairMensagemErroProjeto,
  ProjetoService,
} from "@/services/projetoService";
import { toastErro } from "@/utils/toast";

const TAMANHO_PAGINA_PADRAO = 10;

export type UseProjetoOptions = {
  carregarAutomaticamente?: boolean;
};

type EstadoStoreProjeto = {
  projetos: Projeto[];
  carregandoProjetos: boolean;
  erro: string | null;
  filtrosAtivos: FiltrosProjeto;
  pagina: number;
  tamanhoPagina: number;
  totalItens: number;
  totalPaginas: number;
};

const ESTADO_INICIAL: EstadoStoreProjeto = {
  projetos: [],
  carregandoProjetos: true,
  erro: null,
  filtrosAtivos: {},
  pagina: 1,
  tamanhoPagina: TAMANHO_PAGINA_PADRAO,
  totalItens: 0,
  totalPaginas: 1,
};

let estadoStore: EstadoStoreProjeto = ESTADO_INICIAL;
let requestIdAtual = 0;
let consumidoresAutoLoad = 0;
const listeners = new Set<() => void>();

const emitirMudanca = () => {
  listeners.forEach((listener) => listener());
};

const atualizarStore = (parcial: Partial<EstadoStoreProjeto>) => {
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

export function useProjeto(opcoes?: UseProjetoOptions) {
  const carregarAutomaticamente = opcoes?.carregarAutomaticamente ?? true;
  const estado = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  const listarProjetos = useCallback(async (filtros?: FiltrosProjeto) => {
    const reqId = ++requestIdAtual;

    const paginaAlvo = filtros?.pagina ?? estadoStore.pagina;
    const tamanhoAlvo = filtros?.tamanhoPagina ?? estadoStore.tamanhoPagina;

    atualizarStore({
      carregandoProjetos: true,
      erro: null,
    });

    try {
      const resultado = await ProjetoService.listar({
        ...filtros,
        pagina: paginaAlvo,
        tamanhoPagina: tamanhoAlvo,
      });

      if (reqId !== requestIdAtual) return [];

      atualizarStore({
        projetos: resultado.itens,
        pagina: resultado.pagina,
        tamanhoPagina: resultado.tamanhoPagina,
        totalItens: resultado.totalItens,
        totalPaginas: resultado.totalPaginas,
        erro: null,
      });

      return resultado.itens;
    } catch (error) {
      if (reqId !== requestIdAtual) return [];
      console.error("Erro ao listar projetos:", error);
      atualizarStore({
        erro: "Erro ao listar projetos.",
      });
      toastErro("Erro ao listar projetos");
      return [];
    } finally {
      if (reqId === requestIdAtual) {
        atualizarStore({ carregandoProjetos: false });
      }
    }
  }, []);

  const buscarProjetos = useCallback(
    async (novosFiltros: FiltrosProjeto) => {
      const filtrosComResetPagina: FiltrosProjeto = {
        ...novosFiltros,
        pagina: 1,
        tamanhoPagina: novosFiltros.tamanhoPagina ?? estadoStore.tamanhoPagina,
      };
      atualizarStore({ filtrosAtivos: filtrosComResetPagina, pagina: 1 });
      return await listarProjetos(filtrosComResetPagina);
    },
    [listarProjetos]
  );

  const mudarPagina = useCallback(
    async (novaPagina: number) => {
      if (
        novaPagina < 1 ||
        novaPagina > estadoStore.totalPaginas ||
        novaPagina === estadoStore.pagina
      ) {
        return;
      }

      const filtrosAtualizados: FiltrosProjeto = {
        ...estadoStore.filtrosAtivos,
        pagina: novaPagina,
        tamanhoPagina: estadoStore.tamanhoPagina,
      };

      atualizarStore({
        pagina: novaPagina,
        filtrosAtivos: filtrosAtualizados,
      });

      await listarProjetos(filtrosAtualizados);
    },
    [listarProjetos]
  );

  const cadastrarProjeto = useCallback(
    async (dados: CriarProjeto) => {
      try {
        const novoProjeto = await ProjetoService.cadastrar(dados);

        await listarProjetos({
          ...estadoStore.filtrosAtivos,
          pagina: 1,
          tamanhoPagina: estadoStore.tamanhoPagina,
        });

        return novoProjeto;
      } catch (error) {
        toastErro("Erro ao cadastrar projeto");
        console.error(error);
        return;
      }
    },
    [listarProjetos]
  );

  const adicionarUsuarioProjeto = useCallback(
    async (projetoId: number, usuarioId: string) => {
      try {
        const projetoAtualizado = await ProjetoService.adicionarUsuario(
          projetoId,
          usuarioId
        );

        atualizarStore({
          projetos: estadoStore.projetos.map((item) =>
            item.id === projetoAtualizado.id ? projetoAtualizado : item
          ),
        });

        return projetoAtualizado;
      } catch (error) {
        toastErro(
          extrairMensagemErroProjeto(
            error,
            "Erro ao adicionar usuário ao projeto."
          )
        );
        console.error(error);
        return undefined;
      }
    },
    []
  );

  useEffect(() => {
    if (!carregarAutomaticamente) return;

    consumidoresAutoLoad += 1;
    if (consumidoresAutoLoad === 1) {
      void listarProjetos({
        ...estadoStore.filtrosAtivos,
        pagina: estadoStore.pagina,
        tamanhoPagina: estadoStore.tamanhoPagina,
      });
    }

    return () => {
      consumidoresAutoLoad = Math.max(0, consumidoresAutoLoad - 1);
      if (consumidoresAutoLoad === 0) {
        atualizarStore({
          filtrosAtivos: {},
          pagina: 1,
        });
      }
    };
  }, [carregarAutomaticamente, listarProjetos]);

  return {
    projetos: estado.projetos,
    carregandoProjetos: estado.carregandoProjetos,
    erro: estado.erro,
    filtrosAtivos: estado.filtrosAtivos,
    pagina: estado.pagina,
    tamanhoPagina: estado.tamanhoPagina,
    totalItens: estado.totalItens,
    totalPaginas: estado.totalPaginas,
    listarProjetos,
    buscarProjetos,
    mudarPagina,
    cadastrarProjeto,
    adicionarUsuarioProjeto,
  };
}