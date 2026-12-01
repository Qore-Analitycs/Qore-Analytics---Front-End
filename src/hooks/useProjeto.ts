import { useCallback, useEffect, useSyncExternalStore } from "react";
import type { CriarProjeto, FiltrosProjeto, Projeto } from "@/@types/projeto";
import { ProjetoService } from "@/services/projetoService";
import { toastErro } from "@/utils/toast";

export type UseProjetoOptions = {
  carregarAutomaticamente?: boolean;
};

type EstadoStoreProjeto = {
  projetos: Projeto[];
  carregandoProjetos: boolean;
  erro: string | null;
  filtrosAtivos: FiltrosProjeto;
};

const ESTADO_INICIAL: EstadoStoreProjeto = {
  projetos: [],
  carregandoProjetos: true,
  erro: null,
  filtrosAtivos: {},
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

    atualizarStore({
      carregandoProjetos: true,
      erro: null,
    });

    try {
      const dados = await ProjetoService.listar(filtros);

      if (reqId !== requestIdAtual) return [];

      atualizarStore({
        projetos: dados,
        erro: null,
      });

      return dados;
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
      atualizarStore({ filtrosAtivos: novosFiltros });
      return await listarProjetos(novosFiltros);
    },
    [listarProjetos]
  );

  const cadastrarProjeto = useCallback(
    async (dados: CriarProjeto) => {
      try {
        const novoProjeto = await ProjetoService.cadastrar(dados);

        if (Object.keys(estadoStore.filtrosAtivos).length > 0) {
          await listarProjetos(estadoStore.filtrosAtivos);
        } else {
          atualizarStore({
            projetos: [novoProjeto, ...estadoStore.projetos],
          });
        }

        return novoProjeto;
      } catch (error) {
        toastErro("Erro ao cadastrar projeto");
        console.error(error);
        return;
      }
    },
    [listarProjetos]
  );

  useEffect(() => {
    if (!carregarAutomaticamente) return;

    consumidoresAutoLoad += 1;
    if (consumidoresAutoLoad === 1) {
      void listarProjetos(estadoStore.filtrosAtivos);
    }

    return () => {
      consumidoresAutoLoad = Math.max(0, consumidoresAutoLoad - 1);
      if (consumidoresAutoLoad === 0) {
        atualizarStore({ filtrosAtivos: {} });
      }
    };
  }, [carregarAutomaticamente, listarProjetos]);

  return {
    projetos: estado.projetos,
    carregandoProjetos: estado.carregandoProjetos,
    erro: estado.erro,
    filtrosAtivos: estado.filtrosAtivos,
    listarProjetos,
    buscarProjetos,
    cadastrarProjeto,
  };
}
