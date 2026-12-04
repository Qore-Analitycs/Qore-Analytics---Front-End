import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  ContadoresExecucoesRecentesDto,
  ExecucaoRecenteDashboardDto,
  ExecucoesRecentesResponseDto,
  ProjetoEscopoDashboard,
} from "@/@types/dashboard";
import {
  DashboardService,
  extrairMensagemErroDashboard,
} from "@/services/dashboardService";
import {
  consultarPorProjetosEscopo,
  desserializarProjetosEscopo,
  gerarChaveProjetosEscopo,
  serializarProjetosEscopo,
  type ResultadoPorProjeto,
} from "@/utils/dashboardEscopo";

export type StatusExecucao = "aprovada" | "falhou" | "em_execucao";

export type FiltroExecucao = "todas" | "aprovadas" | "com_falha";

export type ContadoresExecucoesRecentes = {
  todas?: number;
  aprovadas?: number;
  comFalha?: number;
  emExecucao?: number;
};

export type ItemExecucao = {
  id: string;
  execucaoId?: string | number;
  planoTesteId?: string | number;
  projetoId?: number;
  projetoNome?: string;
  suiteNome: string;
  suiteSubtitulo: string;
  status: StatusExecucao;
  statusLabel: string;
  testesPassaram: number | null;
  testesTotal: number | null;
  testesTexto?: string | null;
  duracao: string;
  inicioRelativo: string;
  iniciadoEmMs?: number | null;
  urlAlvo?: string | null;
  relatorioUrl?: string | null;
};

export type DadosExecucoesRecentes = {
  titulo: string | null;
  subtitulo: string | null;
  atualizadoTexto: string | null;
  contadores: ContadoresExecucoesRecentes | null;
  itens: ItemExecucao[];
};

type CacheEscopoExecucoes = {
  escopoChave: string;
  titulo: string | null;
  subtitulo: string | null;
  atualizadoTexto: string | null;
  contadores: ContadoresExecucoesRecentes | null;
};

type EstadoRequisicaoExecucoes = {
  chave: string | null;
  dados: DadosExecucoesRecentes | null;
  erro: string | null;
};

const LIMITE_PADRAO_EXECUCOES = 6;

const REGEX_STATUS_FALHA =
  /(nao[\s_-]*(pass|aprov|concluid)|sem[\s_-]*sucesso|insucess|unsuccess|falh|reprov|erro|error|fail|timeout|expirad|interromp|quebr|cancel|abort|danger|inativ|vermelh|laranja|\bred\b|\borange\b)/;

const REGEX_STATUS_EM_EXECUCAO =
  /(em[\s_-]*execuc|em[\s_-]*andamento|executando|running|in[\s_-]*progress|pendente|pending|aguardando|queued|na[\s_-]*fila|fila)/;

const REGEX_STATUS_SUCESSO =
  /(aprovad|aprov|sucesso|success|passou|\bpassed\b|\bpass\b|\bok\b|\bgreen\b|\bverde\b)/;

const REGEX_STATUS_CONCLUIDO = /(concluid|finalizad)/;

const normalizarTextoComparacao = (valor?: string | null): string =>
  (valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();

const parseInteiroPositivo = (valor?: number | null): number | null =>
  typeof valor === "number" && Number.isInteger(valor) && valor > 0
    ? valor
    : null;

const extrairInteiroNaoNegativo = (...valores: unknown[]): number | null => {
  for (const valor of valores) {
    if (typeof valor === "number" && Number.isFinite(valor) && valor >= 0) {
      return Math.round(valor);
    }
    if (typeof valor === "string" && valor.trim()) {
      const numero = Number(valor.trim().replace(",", "."));
      if (Number.isFinite(numero) && numero >= 0) {
        return Math.round(numero);
      }
    }
  }
  return null;
};

/**
 * Converte a aba selecionada no componente para o valor esperado no query param `status`.
 * Para `todas`, retorna `undefined` para que o parâmetro seja omitido.
 */
export function resolverStatusFiltroApi(
  filtro: FiltroExecucao
): string | undefined {
  switch (filtro) {
    case "aprovadas":
      return "Aprovadas";
    case "com_falha":
      return "Com falha";
    case "todas":
    default:
      return undefined;
  }
}

const TOKEN_ENUM_REGEX = /^[A-Z0-9_]+$|^[a-z0-9]+(_[a-z0-9]+)+$/;

const formatarLabelStatus = (
  status: StatusExecucao,
  textoBruto: string
): string => {
  const fallback =
    status === "aprovada"
      ? "Aprovada"
      : status === "falhou"
        ? "Falhou"
        : "Em execução";

  const limpo = textoBruto.trim();
  if (!limpo || TOKEN_ENUM_REGEX.test(limpo)) {
    return fallback;
  }

  return limpo.charAt(0).toUpperCase() + limpo.slice(1);
};

/**
 * Resolve status visual e rótulo considerando `status` e `statusCodigo`,
 * avaliando padrões de falha antes de termos genéricos de conclusão/sucesso.
 */
export function resolverStatusExecucao(
  item: Pick<
    ExecucaoRecenteDashboardDto,
    | "status"
    | "statusCodigo"
    | "statusTeste"
    | "statusBadge"
    | "statusLabel"
    | "testesAprovados"
    | "testesPassaram"
    | "passosAprovados"
    | "testesTotal"
    | "totalPassos"
  >
): { status: StatusExecucao; statusLabel: string } {
  const codigoBruto =
    item.statusCodigo !== undefined && item.statusCodigo !== null
      ? String(item.statusCodigo)
      : "";
  const statusBruto =
    item.status ??
    item.statusLabel ??
    item.statusTeste ??
    item.statusBadge ??
    "";

  const codigoNorm = normalizarTextoComparacao(codigoBruto).replace(
    /[_-]+/g,
    " "
  );
  const statusNorm = normalizarTextoComparacao(statusBruto).replace(
    /[_-]+/g,
    " "
  );
  const combinado = `${codigoNorm} ${statusNorm}`.trim();

  const aprovados = extrairInteiroNaoNegativo(
    item.testesAprovados,
    item.testesPassaram,
    item.passosAprovados
  );
  const total = extrairInteiroNaoNegativo(item.testesTotal, item.totalPassos);

  let statusNormalizado: StatusExecucao;
  if (
    REGEX_STATUS_FALHA.test(codigoNorm) ||
    REGEX_STATUS_FALHA.test(statusNorm) ||
    REGEX_STATUS_FALHA.test(combinado)
  ) {
    statusNormalizado = "falhou";
  } else if (
    REGEX_STATUS_EM_EXECUCAO.test(codigoNorm) ||
    REGEX_STATUS_EM_EXECUCAO.test(statusNorm) ||
    REGEX_STATUS_EM_EXECUCAO.test(combinado)
  ) {
    statusNormalizado = "em_execucao";
  } else if (
    REGEX_STATUS_SUCESSO.test(codigoNorm) ||
    REGEX_STATUS_SUCESSO.test(statusNorm) ||
    REGEX_STATUS_CONCLUIDO.test(combinado)
  ) {
    statusNormalizado = "aprovada";
  } else if (aprovados !== null && total !== null && total > 0) {
    statusNormalizado = aprovados < total ? "falhou" : "aprovada";
  } else {
    statusNormalizado = "em_execucao";
  }

  return {
    status: statusNormalizado,
    statusLabel: formatarLabelStatus(statusNormalizado, statusBruto),
  };
}

const formatarDuracaoMs = (duracaoMs: number | null): string => {
  if (duracaoMs === null) return "—";
  if (duracaoMs < 1000) return `${duracaoMs}ms`;

  const totalSegundos = Math.round(duracaoMs / 1000);
  const minutos = Math.floor(totalSegundos / 60);
  const segundos = totalSegundos % 60;

  if (minutos === 0) {
    return `${segundos}s`;
  }

  const horas = Math.floor(minutos / 60);
  const minutosRestantes = minutos % 60;
  if (horas > 0) {
    return `${horas}h ${String(minutosRestantes).padStart(2, "0")}m`;
  }

  return `${minutos}m ${String(segundos).padStart(2, "0")}s`;
};

const formatarDataHoraCurta = (data: Date): string =>
  new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(data);

const formatarInicioRelativo = (
  inicioRelativo?: string | null,
  iniciadoEm?: string | null,
  dataHoraFormatada?: string | null
): string => {
  if (typeof inicioRelativo === "string" && inicioRelativo.trim()) {
    return inicioRelativo.trim();
  }

  if (typeof iniciadoEm === "string" && iniciadoEm.trim()) {
    const data = new Date(iniciadoEm.trim());
    if (!Number.isNaN(data.getTime())) {
      const diffMs = Date.now() - data.getTime();
      if (diffMs < 60_000) {
        return diffMs >= -60_000 ? "agora" : formatarDataHoraCurta(data);
      }

      const diffMin = Math.floor(diffMs / 60_000);
      if (diffMin < 60) {
        return `há ${diffMin} min`;
      }

      const diffHoras = Math.floor(diffMin / 60);
      if (diffHoras < 24) {
        return `há ${diffHoras} h`;
      }

      const diffDias = Math.floor(diffHoras / 24);
      if (diffDias < 7) {
        return `há ${diffDias} d`;
      }

      return (
        dataHoraFormatada?.trim() || formatarDataHoraCurta(data)
      );
    }
  }

  if (typeof dataHoraFormatada === "string" && dataHoraFormatada.trim()) {
    return dataHoraFormatada.trim();
  }

  return "—";
};

const selecionarListaItens = (
  origem: ExecucoesRecentesResponseDto
): ExecucaoRecenteDashboardDto[] => {
  const candidatas: Array<ExecucaoRecenteDashboardDto[] | undefined> = [
    origem.itens,
    origem.execucoes,
    Array.isArray(origem.execucoesRecentes)
      ? origem.execucoesRecentes
      : undefined,
  ];

  for (const lista of candidatas) {
    if (Array.isArray(lista) && lista.length > 0) {
      return lista;
    }
  }

  for (const lista of candidatas) {
    if (Array.isArray(lista)) {
      return lista;
    }
  }

  return [];
};

/**
 * Converte um item da resposta de GET /api/Dashboard/execucoes-recentes para o modelo visual do card.
 */
export function normalizarItemExecucaoRecente(
  item: ExecucaoRecenteDashboardDto,
  indice: number
): ItemExecucao {
  const { status, statusLabel } = resolverStatusExecucao(item);

  const suiteNome =
    item.suite?.trim() ||
    item.suiteNome?.trim() ||
    item.tituloTeste?.trim() ||
    item.projetoNome?.trim() ||
    "Suíte sem nome";

  const subtituloDireto =
    item.subtitulo?.trim() || item.suiteSubtitulo?.trim();
  const tipoTexto = item.tipo?.trim() || item.focoTeste?.trim();
  const buildTexto = item.buildReferencia?.trim();
  const partesSubtitulo = [tipoTexto, buildTexto].filter(
    (parte): parte is string => Boolean(parte)
  );
  const suiteSubtitulo =
    subtituloDireto ||
    (partesSubtitulo.length > 0
      ? partesSubtitulo.join(" · ")
      : item.projetoNome?.trim() || "Execução de testes");

  const testesPassaram = extrairInteiroNaoNegativo(
    item.testesAprovados,
    item.testesPassaram,
    item.passosAprovados
  );
  const testesTotal = extrairInteiroNaoNegativo(
    item.testesTotal,
    item.totalPassos
  );
  const testesTexto =
    typeof item.testesTexto === "string" && item.testesTexto.trim()
      ? item.testesTexto.trim()
      : null;

  const duracaoMs = extrairInteiroNaoNegativo(
    item.duracaoMs,
    item.duracaoTotalMs
  );
  const duracao =
    item.duracaoFormatada?.trim() ||
    item.duracao?.trim() ||
    formatarDuracaoMs(duracaoMs);

  const inicioRelativo = formatarInicioRelativo(
    item.inicioRelativo,
    item.iniciadoEm,
    item.dataHoraExecucaoFormatada
  );
  const iniciadoEmMsBruto = item.iniciadoEm ? Date.parse(item.iniciadoEm) : NaN;
  const iniciadoEmMs = Number.isFinite(iniciadoEmMsBruto)
    ? iniciadoEmMsBruto
    : null;

  return {
    id: String(item.execucaoId ?? item.id ?? `exec-${indice}`),
    execucaoId: item.execucaoId ?? item.id,
    planoTesteId: item.planoTesteId,
    projetoId: item.projetoId,
    projetoNome: item.projetoNome,
    suiteNome,
    suiteSubtitulo,
    status,
    statusLabel,
    testesPassaram,
    testesTotal,
    testesTexto,
    duracao,
    inicioRelativo,
    iniciadoEmMs,
    urlAlvo: item.urlAlvo,
    relatorioUrl: item.relatorioUrl,
  };
}

const normalizarContadores = (
  contadores?: ContadoresExecucoesRecentesDto
): ContadoresExecucoesRecentes | null => {
  if (!contadores || typeof contadores !== "object") {
    return null;
  }

  const todas = extrairInteiroNaoNegativo(contadores.todas);
  const aprovadas = extrairInteiroNaoNegativo(contadores.aprovadas);
  const comFalha = extrairInteiroNaoNegativo(contadores.comFalha);
  const emExecucao = extrairInteiroNaoNegativo(contadores.emExecucao);

  if (
    todas === null &&
    aprovadas === null &&
    comFalha === null &&
    emExecucao === null
  ) {
    return null;
  }

  return {
    ...(todas !== null ? { todas } : {}),
    ...(aprovadas !== null ? { aprovadas } : {}),
    ...(comFalha !== null ? { comFalha } : {}),
    ...(emExecucao !== null ? { emExecucao } : {}),
  };
};

export function normalizarExecucoesRecentes(
  resposta: ExecucoesRecentesResponseDto,
  limite = LIMITE_PADRAO_EXECUCOES
): DadosExecucoesRecentes {
  const itensBrutos = selecionarListaItens(resposta);
  const limiteValido =
    parseInteiroPositivo(limite) ?? LIMITE_PADRAO_EXECUCOES;

  return {
    titulo: resposta.titulo?.trim() || null,
    subtitulo: resposta.subtitulo?.trim() || null,
    atualizadoTexto: resposta.atualizadoTexto?.trim() || null,
    contadores: normalizarContadores(resposta.contadores),
    itens: itensBrutos
      .slice(0, limiteValido)
      .map(normalizarItemExecucaoRecente),
  };
}

export type UseExecucoesRecentesDashboardParams = {
  projetoId?: number | null;
  projetosEscopo?: ProjetoEscopoDashboard[];
  empresaId?: number | null;
  dias?: number | null;
  usuarioId?: string | null;
  filtro: FiltroExecucao;
  limite?: number;
  aguardandoProjeto?: boolean;
  habilitado?: boolean;
};

type ConsultaExecucoesParams = {
  projetoId: number;
  empresaId: number | null;
  dias: number | null;
  usuarioId?: string;
  status?: string;
  limite: number;
};

async function consultarExecucoesRecentesProjeto({
  projetoId,
  empresaId,
  dias,
  usuarioId,
  status,
  limite,
}: ConsultaExecucoesParams): Promise<DadosExecucoesRecentes> {
  const resposta = await DashboardService.obterExecucoesRecentes({
    projetoId,
    ...(empresaId !== null ? { empresaId } : {}),
    ...(dias !== null ? { dias } : {}),
    ...(usuarioId ? { usuarioId } : {}),
    ...(status ? { status } : {}),
    limite,
  });

  return normalizarExecucoesRecentes(resposta, limite);
}

const agregarContadoresProjetos = (
  resultados: DadosExecucoesRecentes[]
): ContadoresExecucoesRecentes | null => {
  const chaves: Array<keyof ContadoresExecucoesRecentes> = [
    "todas",
    "aprovadas",
    "comFalha",
    "emExecucao",
  ];

  const acumulado: ContadoresExecucoesRecentes = {};
  let possuiAlgum = false;

  for (const chave of chaves) {
    let soma = 0;
    let encontrou = false;

    for (const dadosProjeto of resultados) {
      const valor = dadosProjeto.contadores?.[chave];
      if (typeof valor === "number") {
        soma += valor;
        encontrou = true;
      }
    }

    if (encontrou) {
      acumulado[chave] = soma;
      possuiAlgum = true;
    }
  }

  return possuiAlgum ? acumulado : null;
};

const obterChavesOrdenacaoExecucao = (
  item: ItemExecucao
): [number, number] => {
  const timestamp =
    typeof item.iniciadoEmMs === "number" && Number.isFinite(item.iniciadoEmMs)
      ? item.iniciadoEmMs
      : 0;
  const execIdNumerico =
    typeof item.execucaoId === "number"
      ? item.execucaoId
      : typeof item.execucaoId === "string"
        ? Number(item.execucaoId)
        : NaN;

  return [timestamp, Number.isFinite(execIdNumerico) ? execIdNumerico : 0];
};

function agregarExecucoesRecentesProjetos(
  resultadosPorProjeto: Array<ResultadoPorProjeto<DadosExecucoesRecentes>>,
  limite: number
): DadosExecucoesRecentes {
  if (resultadosPorProjeto.length === 1) {
    const { projeto, resultado } = resultadosPorProjeto[0];
    return {
      ...resultado,
      itens: resultado.itens.map((item) => ({
        ...item,
        projetoId: item.projetoId ?? projeto.id,
        projetoNome:
          item.projetoNome?.trim() || projeto.nome || item.projetoNome,
      })),
    };
  }

  const mapaItens = new Map<string, ItemExecucao>();

  for (const { projeto, resultado } of resultadosPorProjeto) {
    for (const item of resultado.itens) {
      const itemNormalizado: ItemExecucao = {
        ...item,
        projetoId: item.projetoId ?? projeto.id,
        projetoNome:
          item.projetoNome?.trim() || projeto.nome || item.projetoNome,
      };
      const chaveItem =
        itemNormalizado.execucaoId !== undefined &&
          itemNormalizado.execucaoId !== null
          ? `exec:${String(itemNormalizado.execucaoId)}`
          : `id:${itemNormalizado.projetoId ?? 0}:${itemNormalizado.id}`;

      if (!mapaItens.has(chaveItem)) {
        mapaItens.set(chaveItem, itemNormalizado);
      }
    }
  }

  const itensOrdenados = Array.from(mapaItens.values())
    .sort((a, b) => {
      const [tsA, idA] = obterChavesOrdenacaoExecucao(a);
      const [tsB, idB] = obterChavesOrdenacaoExecucao(b);
      return tsB - tsA || idB - idA;
    })
    .slice(0, limite);

  const listaResultados = resultadosPorProjeto.map((item) => item.resultado);

  return {
    titulo: listaResultados.find((r) => r.titulo)?.titulo ?? null,
    subtitulo: null,
    atualizadoTexto:
      listaResultados.find((r) => r.atualizadoTexto)?.atualizadoTexto ?? null,
    contadores: agregarContadoresProjetos(listaResultados),
    itens: itensOrdenados,
  };
}

export function useExecucoesRecentesDashboard({
  projetoId = null,
  projetosEscopo,
  empresaId = null,
  dias = null,
  usuarioId = null,
  filtro,
  limite = LIMITE_PADRAO_EXECUCOES,
  aguardandoProjeto = false,
  habilitado = true,
}: UseExecucoesRecentesDashboardParams) {
  const projetoIdValido = parseInteiroPositivo(projetoId);
  const empresaIdValido = parseInteiroPositivo(empresaId);
  const diasValido = parseInteiroPositivo(dias);
  const limiteValido = parseInteiroPositivo(limite) ?? LIMITE_PADRAO_EXECUCOES;
  const usuarioIdValido =
    typeof usuarioId === "string" && usuarioId.trim()
      ? usuarioId.trim()
      : undefined;
  const statusApi = resolverStatusFiltroApi(filtro);

  const escopoProjetosSerializado = serializarProjetosEscopo(projetosEscopo);
  const projetosEscopoValidos = useMemo(
    () => desserializarProjetosEscopo(escopoProjetosSerializado),
    [escopoProjetosSerializado]
  );

  const modoTodosProjetos =
    projetoIdValido === null && projetosEscopoValidos.length > 0;

  const escopoChave = !habilitado
    ? null
    : projetoIdValido !== null
      ? `projeto:${projetoIdValido}:${empresaIdValido ?? 0}:${diasValido ?? 0}:${usuarioIdValido ?? ""}:${limiteValido}`
      : modoTodosProjetos
        ? `todos:${gerarChaveProjetosEscopo(projetosEscopoValidos)}:${diasValido ?? 0}:${usuarioIdValido ?? ""}:${limiteValido}`
        : null;

  const chaveAtual =
    escopoChave !== null ? `${escopoChave}:${statusApi ?? "todas"}` : null;

  const [estado, setEstado] = useState<EstadoRequisicaoExecucoes>({
    chave: null,
    dados: null,
    erro: null,
  });
  const [cacheEscopo, setCacheEscopo] = useState<CacheEscopoExecucoes | null>(
    null
  );
  const [recarregandoManual, setRecarregandoManual] = useState(false);

  const requestIdRef = useRef(0);
  const montadoRef = useRef(true);

  const executarRequisicao = useCallback(
    async (
      reqId: number,
      alvoProjetoId: number | null,
      alvoProjetosEscopo: ProjetoEscopoDashboard[],
      paramsBase: Omit<ConsultaExecucoesParams, "projetoId">,
      alvoEscopoChave: string,
      alvoChave: string
    ) => {
      try {
        let dados: DadosExecucoesRecentes;

        if (alvoProjetoId !== null) {
          dados = await consultarExecucoesRecentesProjeto({
            projetoId: alvoProjetoId,
            ...paramsBase,
          });
        } else {
          const resultadosPorProjeto = await consultarPorProjetosEscopo(
            alvoProjetosEscopo,
            (projeto) =>
              consultarExecucoesRecentesProjeto({
                projetoId: projeto.id,
                empresaId: paramsBase.empresaId,
                dias: paramsBase.dias,
                usuarioId: paramsBase.usuarioId,
                status: paramsBase.status,
                limite: paramsBase.limite,
              })
          );

          dados = agregarExecucoesRecentesProjetos(
            resultadosPorProjeto,
            paramsBase.limite
          );
        }

        if (!montadoRef.current || reqId !== requestIdRef.current) return;

        setEstado({
          chave: alvoChave,
          dados,
          erro: null,
        });

        setCacheEscopo((anterior) => ({
          escopoChave: alvoEscopoChave,
          titulo:
            dados.titulo ??
            (anterior?.escopoChave === alvoEscopoChave
              ? anterior.titulo
              : null),
          subtitulo:
            dados.subtitulo ??
            (anterior?.escopoChave === alvoEscopoChave
              ? anterior.subtitulo
              : null),
          atualizadoTexto:
            dados.atualizadoTexto ??
            (anterior?.escopoChave === alvoEscopoChave
              ? anterior.atualizadoTexto
              : null),
          contadores:
            dados.contadores ??
            (anterior?.escopoChave === alvoEscopoChave
              ? anterior.contadores
              : null),
        }));
      } catch (error) {
        if (!montadoRef.current || reqId !== requestIdRef.current) return;

        console.error(
          "Erro ao carregar execuções recentes do dashboard:",
          error
        );
        setEstado({
          chave: alvoChave,
          dados: null,
          erro: extrairMensagemErroDashboard(
            error,
            alvoProjetoId !== null
              ? "Não foi possível carregar as execuções recentes para este projeto."
              : "Não foi possível carregar as execuções recentes dos projetos."
          ),
        });
      } finally {
        if (montadoRef.current && reqId === requestIdRef.current) {
          setRecarregandoManual(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    montadoRef.current = true;

    if (!habilitado || escopoChave === null || chaveAtual === null) {
      return () => {
        montadoRef.current = false;
      };
    }

    const reqId = ++requestIdRef.current;
    void executarRequisicao(
      reqId,
      projetoIdValido,
      projetosEscopoValidos,
      {
        empresaId: empresaIdValido,
        dias: diasValido,
        usuarioId: usuarioIdValido,
        status: statusApi,
        limite: limiteValido,
      },
      escopoChave,
      chaveAtual
    );

    return () => {
      montadoRef.current = false;
    };
  }, [
    chaveAtual,
    diasValido,
    empresaIdValido,
    escopoChave,
    executarRequisicao,
    habilitado,
    limiteValido,
    projetoIdValido,
    projetosEscopoValidos,
    statusApi,
    usuarioIdValido,
  ]);

  const recarregar = useCallback(async () => {
    if (!habilitado || escopoChave === null || chaveAtual === null) {
      return;
    }

    const reqId = ++requestIdRef.current;
    setRecarregandoManual(true);
    await executarRequisicao(
      reqId,
      projetoIdValido,
      projetosEscopoValidos,
      {
        empresaId: empresaIdValido,
        dias: diasValido,
        usuarioId: usuarioIdValido,
        status: statusApi,
        limite: limiteValido,
      },
      escopoChave,
      chaveAtual
    );
  }, [
    chaveAtual,
    diasValido,
    empresaIdValido,
    escopoChave,
    executarRequisicao,
    habilitado,
    limiteValido,
    projetoIdValido,
    projetosEscopoValidos,
    statusApi,
    usuarioIdValido,
  ]);

  const chaveSincronizada =
    habilitado && chaveAtual !== null && estado.chave === chaveAtual;
  const mesmoEscopo =
    habilitado && escopoChave !== null && cacheEscopo?.escopoChave === escopoChave;

  const carregando =
    habilitado &&
    (aguardandoProjeto ||
      (chaveAtual !== null && (!chaveSincronizada || recarregandoManual)));

  const dadosBase = chaveSincronizada ? estado.dados : null;

  return {
    dados: dadosBase,
    tituloApi:
      dadosBase?.titulo ?? (mesmoEscopo ? cacheEscopo?.titulo ?? null : null),
    subtituloApi:
      dadosBase?.subtitulo ??
      (mesmoEscopo ? cacheEscopo?.subtitulo ?? null : null),
    atualizadoTextoApi:
      dadosBase?.atualizadoTexto ??
      (mesmoEscopo ? cacheEscopo?.atualizadoTexto ?? null : null),
    contadores:
      dadosBase?.contadores ??
      (mesmoEscopo ? cacheEscopo?.contadores ?? null : null),
    erro: chaveSincronizada ? estado.erro : null,
    carregando,
    recarregar,
  };
}

