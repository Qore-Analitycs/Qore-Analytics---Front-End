import type { AvaliacaoDodDto } from "@/@types/playwright";
import type {
  FiltrosHistorico,
  FiltrosHistoricoFormulario,
  FiltrosHistoricoLocais,
  HistoricoExecucao,
  RespostaListaHistorico,
} from "@/@types/historico";
import { api } from "@/services/api";

const VALORES_IGNORADOS_FILTRO = new Set([
  "",
  "todos",
  "todas",
  "todos os status",
  "todos os tipos",
  "todos os projetos",
  "todos os responsaveis",
  "todo o periodo",
  "nenhum",
  "nenhuma",
  "nenhum selecionado",
  "nenhuma selecionada",
]);

const REGEX_STATUS_FALHA =
  /(nao[\s_-]*(pass|aprov|concluid)|sem[\s_-]*sucesso|insucess|unsuccess|falh|reprov|erro|error|fail|timeout|expirad|interromp|quebr|cancel|abort|danger|inativ|vermelh|laranja|\bred\b|\borange\b)/;

const REGEX_STATUS_EM_EXECUCAO =
  /(em[\s_-]*execuc|em[\s_-]*andamento|executando|running|in[\s_-]*progress|pendente|pending|aguardando|queued|fila)/;

const REGEX_STATUS_SUCESSO =
  /(aprovad|sucesso|success|passou|\bpassed\b|\bpass\b|\bok\b|\bgreen\b|\bverde\b)/;

const REGEX_STATUS_CONCLUIDO = /(concluid|finalizad)/;

const normalizarTexto = (valor?: string | null): string =>
  (valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();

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

/**
 * Converte os valores em string coletados pelo FiltroPesquisa (variante histórico)
 * para os query params aceitos por GET /api/Playwright/historico.
 */
export function converterFiltrosHistoricoParaApi(
  filtros: FiltrosHistoricoFormulario
): FiltrosHistorico {
  const projetoId = parseProjetoId(filtros.projeto);

  return {
    ...(projetoId !== undefined ? { projetoId } : {}),
  };
}

/**
 * Extrai os filtros complementares (busca textual, projeto, responsável, status e período)
 * coletados pelo FiltroPesquisa.
 */
export function extrairFiltrosLocaisHistorico(
  filtros: FiltrosHistoricoFormulario
): FiltrosHistoricoLocais {
  const projetoId = parseProjetoId(filtros.projeto);
  const responsavelLimpo = filtros.responsavel?.trim();
  const responsavelValido =
    responsavelLimpo &&
    !VALORES_IGNORADOS_FILTRO.has(normalizarTexto(responsavelLimpo))
      ? responsavelLimpo
      : undefined;

  return {
    busca: filtros.busca?.trim() || undefined,
    projetoId,
    responsavel: responsavelValido,
    status: filtros.status?.trim() || undefined,
    periodo: filtros.periodo?.trim() || undefined,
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

  return query;
}

export type CategoriaStatusHistorico = "Sucesso" | "Falha" | "Em execução";

const classificarTextoStatus = (
  textoNorm: string,
  incluirConcluido = false
): CategoriaStatusHistorico | null => {
  if (!textoNorm) return null;

  if (REGEX_STATUS_FALHA.test(textoNorm)) {
    return "Falha";
  }

  if (REGEX_STATUS_EM_EXECUCAO.test(textoNorm)) {
    return "Em execução";
  }

  if (
    REGEX_STATUS_SUCESSO.test(textoNorm) ||
    (incluirConcluido && REGEX_STATUS_CONCLUIDO.test(textoNorm))
  ) {
    return "Sucesso";
  }

  return null;
};

/**
 * Classifica o status de uma execução do histórico em Sucesso, Falha ou Em execução.
 * Avalia falhas antes de termos genéricos de conclusão no statusBadge para
 * impedir que execuções falhas recebam estilização verde de sucesso.
 */
export function resolverStatusHistorico(
  statusTeste?: string | null,
  statusBadge?: string | null
): CategoriaStatusHistorico {
  const testeNorm = normalizarTexto(statusTeste);
  const badgeNorm = normalizarTexto(statusBadge);
  const combinado = `${testeNorm} ${badgeNorm}`.trim();

  return (
    classificarTextoStatus(testeNorm) ??
    classificarTextoStatus(badgeNorm) ??
    classificarTextoStatus(combinado, true) ??
    "Em execução"
  );
}

/**
 * Normaliza o valor selecionado no filtro de status para a categoria do histórico.
 */
export function resolverCategoriaFiltroStatus(
  statusFiltro?: string | null
): CategoriaStatusHistorico | null {
  const norm = normalizarTexto(statusFiltro).replace(/[_-]+/g, " ");
  if (!norm || VALORES_IGNORADOS_FILTRO.has(norm)) {
    return null;
  }

  return classificarTextoStatus(norm, true);
}

const parseDataExecucao = (execucao: HistoricoExecucao): Date | null => {
  if (execucao.iniciadoEm) {
    const dataIso = new Date(execucao.iniciadoEm);
    if (!Number.isNaN(dataIso.getTime())) return dataIso;
  }

  const matchBr = execucao.dataExecucao?.match(
    /^(\d{2})\/(\d{2})\/(\d{4})$/
  );
  if (matchBr) {
    const [, dia, mes, ano] = matchBr;
    const dataBr = new Date(Number(ano), Number(mes) - 1, Number(dia));
    if (!Number.isNaN(dataBr.getTime())) return dataBr;
  }

  return null;
};

/**
 * Aplica refinamento local de busca, tipo, status e período sobre os itens
 * retornados por GET /api/Playwright/historico.
 */
export function filtrarHistoricoLocalmente(
  itens: HistoricoExecucao[],
  filtros?: FiltrosHistoricoLocais
): HistoricoExecucao[] {
  if (!filtros) return itens;

  const termo = normalizarTexto(filtros.busca);
  const projetoIdFiltro = filtros.projetoId;
  const responsavelFiltro = filtros.responsavel?.trim() ?? "";
  const responsavelNorm = normalizarTexto(responsavelFiltro);
  const statusFiltro = normalizarTexto(filtros.status);
  const periodoFiltro = normalizarTexto(filtros.periodo);

  if (
    !termo &&
    projetoIdFiltro === undefined &&
    (!responsavelNorm || VALORES_IGNORADOS_FILTRO.has(responsavelNorm)) &&
    (!statusFiltro || VALORES_IGNORADOS_FILTRO.has(statusFiltro)) &&
    (!periodoFiltro || VALORES_IGNORADOS_FILTRO.has(periodoFiltro))
  ) {
    return itens;
  }

  const agora = new Date();
  const inicioHoje = new Date(
    agora.getFullYear(),
    agora.getMonth(),
    agora.getDate()
  );

  return itens.filter((item) => {
    if (termo) {
      const camposBusca = [
        String(item.execucaoId ?? ""),
        item.tituloTeste,
        item.projetoNome,
        item.focoTeste,
        item.urlAlvo,
        item.executadoPorNome,
        item.executadoPorResumo,
        item.executadoPorEmail,
        item.avaliacaoDod?.avaliadoPor?.nome ?? "",
        item.avaliacaoDod?.avaliadoPor?.assinandoComoTexto ?? "",
      ];
      const correspondeBusca = camposBusca.some((campo) =>
        normalizarTexto(campo).includes(termo)
      );
      if (!correspondeBusca) return false;
    }

    if (projetoIdFiltro !== undefined && Number(item.projetoId) !== projetoIdFiltro) {
      return false;
    }

    if (responsavelNorm && !VALORES_IGNORADOS_FILTRO.has(responsavelNorm)) {
      const idResponsavel = normalizarTexto(item.executadoPorId);
      const nomeResponsavel = normalizarTexto(item.executadoPorNome);
      const resumoResponsavel = normalizarTexto(item.executadoPorResumo);

      const correspondeResponsavel =
        idResponsavel === responsavelNorm ||
        nomeResponsavel.includes(responsavelNorm) ||
        resumoResponsavel.includes(responsavelNorm);

      if (!correspondeResponsavel) return false;
    }

    if (statusFiltro && !VALORES_IGNORADOS_FILTRO.has(statusFiltro)) {
      const categoriaItem = resolverStatusHistorico(
        item.statusTeste,
        item.statusBadge
      );
      const categoriaFiltro = resolverCategoriaFiltroStatus(statusFiltro);

      const correspondeStatus = categoriaFiltro
        ? categoriaItem === categoriaFiltro
        : normalizarTexto(item.statusTeste).includes(statusFiltro) ||
          normalizarTexto(item.statusBadge).includes(statusFiltro);

      if (!correspondeStatus) return false;
    }

    if (periodoFiltro && !VALORES_IGNORADOS_FILTRO.has(periodoFiltro)) {
      const dataItem = parseDataExecucao(item);
      if (dataItem) {
        if (periodoFiltro === "hoje" && dataItem < inicioHoje) {
          return false;
        }
        if (periodoFiltro === "7dias") {
          const limite7 = new Date(inicioHoje);
          limite7.setDate(limite7.getDate() - 7);
          if (dataItem < limite7) return false;
        }
        if (periodoFiltro === "30dias") {
          const limite30 = new Date(inicioHoje);
          limite30.setDate(limite30.getDate() - 30);
          if (dataItem < limite30) return false;
        }
      }
    }

    return true;
  });
}

interface ExecucaoResumoAssinatura {
  execucaoId: number;
  statusDod?: string;
  avaliacaoDod?: AvaliacaoDodDto | null;
}

interface RespostaExecucoesPaginada {
  itens?: ExecucaoResumoAssinatura[];
}

const extrairItensExecucoes = (
  data: ExecucaoResumoAssinatura[] | RespostaExecucoesPaginada | undefined
): ExecucaoResumoAssinatura[] => {
  if (Array.isArray(data)) return data;
  return Array.isArray(data?.itens) ? data.itens : [];
};

export const HistoricoService = {
  async listar(filtros?: FiltrosHistorico): Promise<HistoricoExecucao[]> {
    const query = montarQueryHistorico(filtros);
    const config =
      Object.keys(query).length > 0 ? { params: query } : undefined;

    const [respostaHistorico, respostaExecucoes] = await Promise.all([
      api.get<HistoricoExecucao[] | RespostaListaHistorico>(
        "Playwright/historico",
        config
      ),
      api
        .get<ExecucaoResumoAssinatura[] | RespostaExecucoesPaginada>(
          "Playwright/execucoes",
          { params: { ...query, pagina: 1, tamanhoPagina: 100 } }
        )
        .catch(() => null),
    ]);

    const itensHistorico = Array.isArray(respostaHistorico.data)
      ? respostaHistorico.data
      : Array.isArray(respostaHistorico.data?.itens)
        ? respostaHistorico.data.itens
        : [];

    const mapaAssinaturas = new Map<number, ExecucaoResumoAssinatura>();
    extrairItensExecucoes(respostaExecucoes?.data).forEach((exec) => {
      if (exec.execucaoId) {
        mapaAssinaturas.set(exec.execucaoId, exec);
      }
    });

    return itensHistorico.map((item) => {
      const resumo = mapaAssinaturas.get(Number(item.execucaoId));
      if (!resumo) return item;

      const avaliacao = item.avaliacaoDod ?? resumo.avaliacaoDod ?? null;
      return {
        ...item,
        statusDod: item.statusDod || resumo.statusDod,
        avaliacaoDod: avaliacao,
        assinaturaQaBase64:
          item.assinaturaQaBase64 ?? avaliacao?.assinaturaBase64 ?? null,
      };
    });
  },
};
