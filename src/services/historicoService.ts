import type {
  FiltrosHistorico,
  FiltrosHistoricoFormulario,
  HistoricoExecucao,
  RespostaListaHistorico,
} from "@/@types/historico";
import { api } from "@/services/api";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const VALORES_IGNORADOS_FILTRO = new Set([
  "",
  "todos",
  "todas",
  "nenhum",
  "nenhuma",
]);

const parseProjetoId = (valor?: string | number): number | undefined => {
  if (typeof valor === "number") {
    return Number.isInteger(valor) && valor > 0 ? valor : undefined;
  }

  if (typeof valor !== "string") return undefined;

  const limpo = valor.trim();
  if (!limpo || VALORES_IGNORADOS_FILTRO.has(limpo.toLowerCase())) {
    return undefined;
  }

  const numero = Number(limpo);
  return Number.isInteger(numero) && numero > 0 ? numero : undefined;
};

const parseUsuarioId = (valor?: string): string | undefined => {
  if (typeof valor !== "string") return undefined;

  const limpo = valor.trim();
  if (!limpo || VALORES_IGNORADOS_FILTRO.has(limpo.toLowerCase())) {
    return undefined;
  }

  return UUID_REGEX.test(limpo) ? limpo : undefined;
};

/**
 * Converte os valores em string coletados pelo FiltroPesquisa (variante histórico)
 * para os query params aceitos por GET /api/Playwright/historico.
 */
export function converterFiltrosHistoricoParaApi(
  filtros: FiltrosHistoricoFormulario
): FiltrosHistorico {
  const projetoId = parseProjetoId(filtros.projeto);
  const usuarioId = parseUsuarioId(filtros.responsavel);

  return {
    ...(projetoId !== undefined ? { projetoId } : {}),
    ...(usuarioId !== undefined ? { usuarioId } : {}),
  };
}

/**
 * Monta apenas os query params válidos para GET /api/Playwright/historico,
 * omitindo chaves vazias, inválidas ou undefined.
 */
export function montarQueryHistorico(
  filtros?: FiltrosHistorico
): Record<string, string | number> {
  if (!filtros) return {};

  const query: Record<string, string | number> = {};

  const projetoId = parseProjetoId(filtros.projetoId);
  if (projetoId !== undefined) {
    query.projetoId = projetoId;
  }

  const usuarioId = parseUsuarioId(filtros.usuarioId);
  if (usuarioId !== undefined) {
    query.usuarioId = usuarioId;
  }

  return query;
}

export const HistoricoService = {
  async listar(filtros?: FiltrosHistorico): Promise<HistoricoExecucao[]> {
    const query = montarQueryHistorico(filtros);
    const config =
      Object.keys(query).length > 0 ? { params: query } : undefined;

    const resposta = await api.get<
      HistoricoExecucao[] | RespostaListaHistorico
    >("Playwright/historico", config);

    if (Array.isArray(resposta.data)) {
      return resposta.data;
    }

    return Array.isArray(resposta.data?.itens) ? resposta.data.itens : [];
  },
};
