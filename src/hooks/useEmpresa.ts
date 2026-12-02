import { useCallback, useEffect, useSyncExternalStore } from "react";
import type { CriarEmpresa, Empresa, FiltrosEmpresa } from "@/@types/empresa";
import {
  EmpresaService,
  filtrarEmpresasPorStatus,
} from "@/services/empresa";
import { toastErro } from "@/utils/toast";

export type UseEmpresaOptions = {
  carregarAutomaticamente?: boolean;
};

type EstadoStoreEmpresa = {
  empresasBrutas: Empresa[];
  empresas: Empresa[];
  carregando: boolean;
  erro: string | null;
  filtrosAtivos: FiltrosEmpresa;
  statusFiltro: string;
};

const ESTADO_INICIAL: EstadoStoreEmpresa = {
  empresasBrutas: [],
  empresas: [],
  carregando: true,
  erro: null,
  filtrosAtivos: {},
  statusFiltro: "",
};

let estadoStore: EstadoStoreEmpresa = ESTADO_INICIAL;
let requestIdAtual = 0;
let consumidoresAutoLoad = 0;
const listeners = new Set<() => void>();

const emitirMudanca = () => {
  listeners.forEach((listener) => listener());
};

const atualizarStore = (parcial: Partial<EstadoStoreEmpresa>) => {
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

export function useEmpresa(opcoes?: UseEmpresaOptions) {
  const carregarAutomaticamente = opcoes?.carregarAutomaticamente ?? true;
  const estado = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  const listarEmpresas = useCallback(
    async (filtros?: FiltrosEmpresa, status?: string) => {
      const reqId = ++requestIdAtual;
      const statusAplicado = status ?? estadoStore.statusFiltro;

      atualizarStore({
        carregando: true,
        erro: null,
      });

      try {
        const dados = await EmpresaService.listar(filtros);

        if (reqId !== requestIdAtual) return [];

        const filtradas = filtrarEmpresasPorStatus(dados, statusAplicado);
        atualizarStore({
          empresasBrutas: dados,
          empresas: filtradas,
          erro: null,
        });

        return filtradas;
      } catch (error) {
        if (reqId !== requestIdAtual) return [];
        console.error("Erro ao listar empresas:", error);
        atualizarStore({
          erro: "Erro ao carregar empresas.",
        });
        toastErro("Erro ao listar empresas");
        return [];
      } finally {
        if (reqId === requestIdAtual) {
          atualizarStore({ carregando: false });
        }
      }
    },
    []
  );

  const buscarEmpresas = useCallback(
    async (novosFiltros: FiltrosEmpresa, status?: string) => {
      const statusLimpo = status ?? "";
      atualizarStore({
        filtrosAtivos: novosFiltros,
        statusFiltro: statusLimpo,
      });
      return await listarEmpresas(novosFiltros, statusLimpo);
    },
    [listarEmpresas]
  );

  const cadastrarEmpresa = useCallback(async (dados: CriarEmpresa) => {
    try {
      const novaEmpresa = await EmpresaService.cadastrar(dados);
      const novasBrutas = [novaEmpresa, ...estadoStore.empresasBrutas];
      atualizarStore({
        empresasBrutas: novasBrutas,
        empresas: filtrarEmpresasPorStatus(
          novasBrutas,
          estadoStore.statusFiltro
        ),
      });

      return novaEmpresa;
    } catch (error) {
      console.error("Erro ao cadastrar empresa:", error);
      toastErro("Erro ao cadastrar empresa");
      return;
    }
  }, []);

  useEffect(() => {
    if (!carregarAutomaticamente) return;

    consumidoresAutoLoad += 1;
    if (consumidoresAutoLoad === 1) {
      void listarEmpresas(estadoStore.filtrosAtivos, estadoStore.statusFiltro);
    }

    return () => {
      consumidoresAutoLoad = Math.max(0, consumidoresAutoLoad - 1);
      if (consumidoresAutoLoad === 0) {
        atualizarStore({ filtrosAtivos: {}, statusFiltro: "" });
      }
    };
  }, [carregarAutomaticamente, listarEmpresas]);

  return {
    empresas: estado.empresas,
    carregando: estado.carregando,
    erro: estado.erro,
    filtrosAtivos: estado.filtrosAtivos,
    listarEmpresas,
    buscarEmpresas,
    cadastrarEmpresa,
  };
}
