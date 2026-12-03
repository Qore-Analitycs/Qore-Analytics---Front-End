import axios from "axios";
import type {
  DashboardMonitoramentoDto,
  DashboardResumoResponseDto,
  ExecucaoRecenteDashboardDto,
  ExecucoesRecentesResponseDto,
  FiltrosDashboard,
  FiltrosDashboardMonitoramento,
  FiltrosExecucoesRecentes,
  FiltrosHistoricoLatencia,
  HistoricoLatenciaDashboardDto,
  PontoHistoricoLatenciaDto,
} from "@/@types/dashboard";
import { api } from "./api";

const VALORES_IGNORADOS_QUERY = new Set(["", "todas", "todos"]);

type FiltrosDashboardCombinados = FiltrosDashboard &
  FiltrosDashboardMonitoramento &
  FiltrosHistoricoLatencia &
  FiltrosExecucoesRecentes;

const limparTextoQuery = (valor?: string | null): string | undefined => {
  if (typeof valor !== "string") return undefined;
  const limpo = valor.trim();
  if (!limpo || VALORES_IGNORADOS_QUERY.has(limpo.toLowerCase())) {
    return undefined;
  }
  return limpo;
};

const parseInteiroPositivoQuery = (
  valor?: number | string | null
): number | undefined => {
  if (valor === undefined || valor === null) return undefined;
  const numero = typeof valor === "number" ? valor : Number(String(valor).trim());
  return Number.isInteger(numero) && numero > 0 ? numero : undefined;
};

/**
 * Monta os query params válidos para os endpoints do Dashboard,
 * omitindo chaves vazias, nulas, indefinidas ou com opções padrão ("todas").
 */
export function montarQueryDashboard(
  filtros?: FiltrosDashboardCombinados
): Record<string, string | number | boolean> {
  if (!filtros) return {};

  const query: Record<string, string | number | boolean> = {};

  const projetoId = parseInteiroPositivoQuery(filtros.projetoId);
  if (projetoId !== undefined) {
    query.projetoId = projetoId;
  }

  const empresaId = parseInteiroPositivoQuery(filtros.empresaId);
  if (empresaId !== undefined) {
    query.empresaId = empresaId;
  }

  const dias = parseInteiroPositivoQuery(filtros.dias);
  if (dias !== undefined) {
    query.dias = dias;
  }

  const usuarioId = limparTextoQuery(filtros.usuarioId);
  if (usuarioId) {
    query.usuarioId = usuarioId;
  }

  const periodo = limparTextoQuery(filtros.periodo);
  if (periodo) {
    query.periodo = periodo;
  }

  if (typeof filtros.apenasAtivos === "boolean") {
    query.apenasAtivos = filtros.apenasAtivos;
  }

  const janela = limparTextoQuery(filtros.janela);
  if (janela) {
    query.janela = janela;
  }

  const agrupamento = limparTextoQuery(filtros.agrupamento);
  if (agrupamento) {
    query.agrupamento = agrupamento;
  }

  const status = limparTextoQuery(filtros.status);
  if (status) {
    query.status = status;
  }

  const limite = parseInteiroPositivoQuery(filtros.limite);
  if (limite !== undefined) {
    query.limite = limite;
  }

  return query;
}

const criarConfigParams = (filtros?: FiltrosDashboardCombinados) => {
  const query = montarQueryDashboard(filtros);
  return Object.keys(query).length > 0 ? { params: query } : undefined;
};

export const extrairMensagemErroDashboard = (
  error: unknown,
  fallback = "Não foi possível carregar os dados do painel de monitoramento."
): string => {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    const data = error.response?.data as
      | {
          mensagem?: string;
          message?: string;
          title?: string;
          errors?: Record<string, string[]>;
        }
      | string
      | undefined;

    if (typeof data === "string" && data.trim()) {
      return data;
    }

    if (data && typeof data === "object") {
      if (data.mensagem) return data.mensagem;
      if (data.message) return data.message;
      if (data.errors) {
        const primeiraMensagem = Object.values(data.errors)
          .flat()
          .find((item) => typeof item === "string" && item.trim().length > 0);
        if (primeiraMensagem) return primeiraMensagem;
      }
      if (data.title) return data.title;
    }

    if (status === 401) {
      return "Sua sessão expirou ou não está autenticada. Faça login novamente.";
    }
    if (status === 403) {
      return "Você não possui permissão para visualizar estes dados.";
    }
    if (status && status >= 500) {
      return "Erro interno no servidor ao carregar os dados do painel.";
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
};

export const DashboardService = {
  /**
   * GET /api/Dashboard/monitoramento
   */
  async obterMonitoramento(
    filtros?: FiltrosDashboardMonitoramento
  ): Promise<DashboardMonitoramentoDto> {
    const { data } = await api.get<DashboardMonitoramentoDto>(
      "Dashboard/monitoramento",
      criarConfigParams(filtros)
    );
    return data ?? {};
  },

  /**
   * GET /api/Dashboard
   */
  async obterResumo(
    filtros?: FiltrosDashboard
  ): Promise<DashboardResumoResponseDto> {
    const { data } = await api.get<DashboardResumoResponseDto>(
      "Dashboard",
      criarConfigParams(filtros)
    );
    return data ?? {};
  },

  /**
   * GET /api/Dashboard/historico-latencia
   */
  async obterHistoricoLatencia(
    filtros?: FiltrosHistoricoLatencia
  ): Promise<HistoricoLatenciaDashboardDto> {
    const { data } = await api.get<
      HistoricoLatenciaDashboardDto | PontoHistoricoLatenciaDto[]
    >("Dashboard/historico-latencia", criarConfigParams(filtros));

    if (Array.isArray(data)) {
      return { pontos: data };
    }

    return data ?? {};
  },

  /**
   * GET /api/Dashboard/execucoes-recentes
   */
  async obterExecucoesRecentes(
    filtros?: FiltrosExecucoesRecentes
  ): Promise<ExecucoesRecentesResponseDto> {
    const { data } = await api.get<
      ExecucoesRecentesResponseDto | ExecucaoRecenteDashboardDto[]
    >("Dashboard/execucoes-recentes", criarConfigParams(filtros));

    if (Array.isArray(data)) {
      return { itens: data, totalItens: data.length };
    }

    if (
      data &&
      data.execucoesRecentes &&
      !Array.isArray(data.execucoesRecentes) &&
      typeof data.execucoesRecentes === "object"
    ) {
      return data.execucoesRecentes;
    }

    return data ?? {};
  },
};

