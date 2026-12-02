import {
  useCallback,
  useEffect,
  useSyncExternalStore,
  type SetStateAction,
} from "react";
import type {
  FiltrosHistorico,
  FiltrosHistoricoLocais,
  HistoricoExecucao,
} from "@/@types/historico";
import type { OpcaoSelect } from "@/components/select/select";
import {
  HistoricoService,
  filtrarHistoricoLocalmente,
} from "@/services/historicoService";
import { toastErro } from "@/utils/toast";

export type UseHistoricoOptions = {
  carregarAutomaticamente?: boolean;
};

type EstadoStoreHistorico = {
  historicoBruto: HistoricoExecucao[];
  historico: HistoricoExecucao[];
  projetosDisponiveis: OpcaoSelect[];
  responsaveisDisponiveis: OpcaoSelect[];
  tiposDisponiveis: OpcaoSelect[];
  carregando: boolean;
  erro: string | null;
  filtrosAtivos: FiltrosHistorico;
  filtrosLocaisAtivos: FiltrosHistoricoLocais;
};

const ESTADO_INICIAL: EstadoStoreHistorico = {
  historicoBruto: [],
  historico: [],
  projetosDisponiveis: [],
  responsaveisDisponiveis: [],
  tiposDisponiveis: [],
  carregando: false,
  erro: null,
  filtrosAtivos: {},
  filtrosLocaisAtivos: {},
};

let estadoStore: EstadoStoreHistorico = ESTADO_INICIAL;
let requestIdAtual = 0;
let consumidoresAutoLoad = 0;
const listeners = new Set<() => void>();

const emitirMudanca = () => {
  listeners.forEach((listener) => listener());
};

const atualizarStore = (parcial: Partial<EstadoStoreHistorico>) => {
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

const mesclarOpcoes = (
  anteriores: OpcaoSelect[],
  novas: OpcaoSelect[]
): OpcaoSelect[] => {
  if (novas.length === 0) return anteriores;

  const mapa = new Map<string, string>();
  anteriores.forEach((op) => mapa.set(op.valor, op.texto));

  let houveAlteracao = false;
  novas.forEach((op) => {
    if (!mapa.has(op.valor) || mapa.get(op.valor) !== op.texto) {
      mapa.set(op.valor, op.texto);
      houveAlteracao = true;
    }
  });

  if (!houveAlteracao) return anteriores;

  return Array.from(mapa.entries())
    .map(([valor, texto]) => ({ valor, texto }))
    .sort((a, b) => a.texto.localeCompare(b.texto, "pt-BR"));
};

const extrairOpcoesDeHistorico = (dados: HistoricoExecucao[]) => {
  const projetos: OpcaoSelect[] = [];
  const responsaveis: OpcaoSelect[] = [];
  const tipos: OpcaoSelect[] = [];

  dados.forEach((item) => {
    if (
      typeof item.projetoId === "number" &&
      Number.isInteger(item.projetoId) &&
      item.projetoId > 0
    ) {
      projetos.push({
        valor: String(item.projetoId),
        texto: item.projetoNome?.trim() || `Projeto #${item.projetoId}`,
      });
    }

    const usuarioId = item.executadoPorId?.trim();
    const usuarioNome = item.executadoPorNome?.trim();
    if (usuarioId && usuarioNome) {
      responsaveis.push({
        valor: usuarioId,
        texto: usuarioNome,
      });
    }

    const foco = item.focoTeste?.trim();
    if (foco) {
      tipos.push({
        valor: foco.toLowerCase(),
        texto: foco,
      });
    }
  });

  return { projetos, responsaveis, tipos };
};

export function useHistorico(opcoes?: UseHistoricoOptions) {
  const carregarAutomaticamente = opcoes?.carregarAutomaticamente ?? true;
  const estado = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  const listarHistorico = useCallback(
    async (
      filtros?: FiltrosHistorico,
      filtrosLocais?: FiltrosHistoricoLocais
    ) => {
      const reqId = ++requestIdAtual;
      const locaisAplicados = filtrosLocais ?? estadoStore.filtrosLocaisAtivos;

      atualizarStore({
        carregando: true,
        erro: null,
      });

      try {
        const dados = await HistoricoService.listar(filtros);

        if (reqId !== requestIdAtual) return [];

        const { projetos, responsaveis, tipos } =
          extrairOpcoesDeHistorico(dados);
        const filtrados = filtrarHistoricoLocalmente(dados, locaisAplicados);

        atualizarStore({
          historicoBruto: dados,
          historico: filtrados,
          projetosDisponiveis: mesclarOpcoes(
            estadoStore.projetosDisponiveis,
            projetos
          ),
          responsaveisDisponiveis: mesclarOpcoes(
            estadoStore.responsaveisDisponiveis,
            responsaveis
          ),
          tiposDisponiveis: mesclarOpcoes(estadoStore.tiposDisponiveis, tipos),
          erro: null,
        });

        return filtrados;
      } catch (error) {
        if (reqId !== requestIdAtual) return [];
        console.error("Erro ao listar histórico de testes:", error);
        atualizarStore({
          erro: "Erro ao carregar o histórico de testes.",
        });
        toastErro("Erro ao carregar histórico de testes");
        return [];
      } finally {
        if (reqId === requestIdAtual) {
          atualizarStore({ carregando: false });
        }
      }
    },
    []
  );

  const buscarHistorico = useCallback(
    async (
      novosFiltros: FiltrosHistorico,
      novosFiltrosLocais: FiltrosHistoricoLocais = {}
    ) => {
      atualizarStore({
        filtrosAtivos: novosFiltros,
        filtrosLocaisAtivos: novosFiltrosLocais,
      });
      return await listarHistorico(novosFiltros, novosFiltrosLocais);
    },
    [listarHistorico]
  );

  const setTestes = useCallback(
    (valor: SetStateAction<HistoricoExecucao[]>) => {
      const proximo =
        typeof valor === "function" ? valor(estadoStore.historico) : valor;
      atualizarStore({
        historicoBruto: proximo,
        historico: proximo,
      });
    },
    []
  );

  useEffect(() => {
    if (!carregarAutomaticamente) return;

    consumidoresAutoLoad += 1;
    if (consumidoresAutoLoad === 1) {
      void listarHistorico(
        estadoStore.filtrosAtivos,
        estadoStore.filtrosLocaisAtivos
      );
    }

    return () => {
      consumidoresAutoLoad = Math.max(0, consumidoresAutoLoad - 1);
      if (consumidoresAutoLoad === 0) {
        atualizarStore({ filtrosAtivos: {}, filtrosLocaisAtivos: {} });
      }
    };
  }, [carregarAutomaticamente, listarHistorico]);

  return {
    historico: estado.historico,
    testes: estado.historico,
    setTestes,
    projetosDisponiveis: estado.projetosDisponiveis,
    responsaveisDisponiveis: estado.responsaveisDisponiveis,
    tiposDisponiveis: estado.tiposDisponiveis,
    carregando: estado.carregando,
    erro: estado.erro,
    filtrosAtivos: estado.filtrosAtivos,
    listarHistorico,
    buscarHistorico,
  };
}

export default useHistorico;
