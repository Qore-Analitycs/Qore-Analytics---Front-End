import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  HistoricoLatenciaDashboardDto,
  PeriodoHistoricoDias,
  PontoHistoricoLatenciaDto,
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
} from "@/utils/dashboardEscopo";

export type PontoHistoricoExecucao = {
  rotulo: string;
  dataCompleta?: string;
  sucesso: number;
  falhas: number;
  total: number;
  destaquePico?: boolean;
};

export type DadosHistoricoExecucoes = {
  janelaDias: number;
  pontos: PontoHistoricoExecucao[];
  execucoesBemSucedidas: number;
  falhasTimeouts: number;
  totalExecucoes: number;
  totalPassosExecutados: number | null;
  taxaAderenciaTexto: string;
};

type EstadoRequisicaoHistorico = {
  chave: string | null;
  dados: DadosHistoricoExecucoes | null;
  erro: string | null;
};

const extrairNumeroNaoNegativo = (...valores: unknown[]): number | null => {
  for (const valor of valores) {
    if (typeof valor === "number" && Number.isFinite(valor) && valor >= 0) {
      return valor;
    }
    if (typeof valor === "string" && valor.trim()) {
      const normalizado = Number(valor.trim().replace(",", "."));
      if (Number.isFinite(normalizado) && normalizado >= 0) {
        return normalizado;
      }
    }
  }
  return null;
};

const formatarDataPonto = (
  textoBruto: string
): { rotulo: string; dataCompleta?: string } => {
  const limpo = textoBruto.trim();
  if (!limpo) return { rotulo: "—" };

  // Padrão ISO YYYY-MM-DD ou YYYY-MM-DDTHH:mm:ss...
  const matchIso = limpo.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T\s].*)?$/);
  if (matchIso) {
    const [, ano, mes, dia] = matchIso;
    return {
      rotulo: `${dia}/${mes}`,
      dataCompleta: `${dia}/${mes}/${ano}`,
    };
  }

  // Padrão DD/MM/YYYY
  const matchBr = limpo.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (matchBr) {
    const [, dia, mes] = matchBr;
    return {
      rotulo: `${dia}/${mes}`,
      dataCompleta: limpo,
    };
  }

  return { rotulo: limpo };
};

const selecionarListaPontos = (
  origem: HistoricoLatenciaDashboardDto
): PontoHistoricoLatenciaDto[] => {
  const candidatas = [
    origem.pontosDiarios,
    origem.pontos,
    origem.dados,
    origem.itens,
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

const mapearPontoHistorico = (
  ponto: PontoHistoricoLatenciaDto,
  indice: number
): PontoHistoricoExecucao => {
  const brutoRotulo =
    ponto.rotulo ??
    ponto.dataFormatada ??
    ponto.diaFormatado ??
    ponto.dia ??
    ponto.label ??
    ponto.horario ??
    ponto.data ??
    ponto.dataReferencia ??
    ponto.dataHora ??
    `Dia ${indice + 1}`;

  const { rotulo, dataCompleta } = formatarDataPonto(String(brutoRotulo));

  const sucesso =
    extrairNumeroNaoNegativo(
      ponto.execucoesBemSucedidas,
      ponto.sucesso,
      ponto.bemSucedidas,
      ponto.aprovadas,
      ponto.quantidadeSucesso,
      ponto.passaram
    ) ?? 0;

  const falhas =
    extrairNumeroNaoNegativo(
      ponto.falhasTimeouts,
      ponto.falhas,
      ponto.falhasETimeouts,
      ponto.reprovadas,
      ponto.quantidadeFalhas,
      ponto.erros
    ) ?? 0;

  const totalInformado = extrairNumeroNaoNegativo(
    ponto.totalExecucoes,
    ponto.totalTestes,
    ponto.total,
    ponto.quantidade
  );

  const total = totalInformado ?? sucesso + falhas;

  return {
    rotulo,
    dataCompleta,
    sucesso,
    falhas,
    total,
    destaquePico: Boolean(ponto.destaquePico),
  };
};

const formatarPercentualAderencia = (valor: number): string =>
  `${valor.toLocaleString("pt-BR", {
    minimumFractionDigits: Number.isInteger(valor) ? 0 : 1,
    maximumFractionDigits: 1,
  })}%`;

const formatarTaxaAderencia = (
  origem: HistoricoLatenciaDashboardDto,
  execucoesBemSucedidas: number,
  totalExecucoes: number
): string => {
  if (
    typeof origem.taxaAderenciaTexto === "string" &&
    origem.taxaAderenciaTexto.trim()
  ) {
    return origem.taxaAderenciaTexto.trim();
  }

  const taxaNumerica = extrairNumeroNaoNegativo(
    origem.taxaAderenciaPercentual,
    origem.taxaAderencia
  );

  if (taxaNumerica !== null) {
    return formatarPercentualAderencia(taxaNumerica);
  }

  if (totalExecucoes <= 0) {
    return "—";
  }

  return formatarPercentualAderencia(
    (execucoesBemSucedidas / totalExecucoes) * 100
  );
};

/**
 * Normaliza a resposta de GET /api/Dashboard/historico-latencia
 * mantendo apenas dados de quantidade de execuções e passos (sem métricas de latência).
 */
export function normalizarHistoricoExecucoes(
  resposta: HistoricoLatenciaDashboardDto,
  diasSelecionados: PeriodoHistoricoDias
): DadosHistoricoExecucoes {
  const listaBruta = selecionarListaPontos(resposta);
  const pontos = listaBruta.map(mapearPontoHistorico);

  const somaSucessoPontos = pontos.reduce((acc, item) => acc + item.sucesso, 0);
  const somaFalhasPontos = pontos.reduce((acc, item) => acc + item.falhas, 0);
  const somaTotalPontos = pontos.reduce((acc, item) => acc + item.total, 0);

  const execucoesBemSucedidas =
    extrairNumeroNaoNegativo(
      resposta.execucoesBemSucedidas,
      resposta.totalSucesso
    ) ?? somaSucessoPontos;

  const falhasTimeouts =
    extrairNumeroNaoNegativo(
      resposta.falhasTimeouts,
      resposta.totalFalhas
    ) ?? somaFalhasPontos;

  const totalExecucoes =
    extrairNumeroNaoNegativo(
      resposta.totalExecucoes,
      resposta.totalTestes
    ) ??
    (execucoesBemSucedidas + falhasTimeouts > 0
      ? execucoesBemSucedidas + falhasTimeouts
      : somaTotalPontos);

  const totalPassosExecutados = extrairNumeroNaoNegativo(
    resposta.totalPassosExecutados
  );

  const janelaDias =
    extrairNumeroNaoNegativo(resposta.janelaDias) ?? diasSelecionados;

  return {
    janelaDias,
    pontos,
    execucoesBemSucedidas,
    falhasTimeouts,
    totalExecucoes,
    totalPassosExecutados,
    taxaAderenciaTexto: formatarTaxaAderencia(
      resposta,
      execucoesBemSucedidas,
      totalExecucoes
    ),
  };
}

export type UseHistoricoExecucoesDashboardParams = {
  projetoId?: number | null;
  projetosEscopo?: ProjetoEscopoDashboard[];
  empresaId?: number | null;
  dias: PeriodoHistoricoDias;
  aguardandoProjeto?: boolean;
};

async function consultarHistoricoProjeto(
  projetoId: number,
  empresaId: number | null,
  dias: PeriodoHistoricoDias
): Promise<DadosHistoricoExecucoes> {
  const resposta = await DashboardService.obterHistoricoLatencia({
    projetoId,
    ...(empresaId !== null ? { empresaId } : {}),
    dias,
  });

  return normalizarHistoricoExecucoes(resposta, dias);
}

function agregarHistoricosProjetos(
  resultados: DadosHistoricoExecucoes[],
  dias: PeriodoHistoricoDias
): DadosHistoricoExecucoes {
  if (resultados.length === 1) {
    return resultados[0];
  }

  const mapaPontos = new Map<string, PontoHistoricoExecucao>();
  let execucoesBemSucedidas = 0;
  let falhasTimeouts = 0;
  let totalExecucoes = 0;
  let somaPassos = 0;
  let possuiPassos = false;
  let maiorJanelaDias = 0;

  for (const dadosProjeto of resultados) {
    maiorJanelaDias = Math.max(maiorJanelaDias, dadosProjeto.janelaDias);
    execucoesBemSucedidas += dadosProjeto.execucoesBemSucedidas;
    falhasTimeouts += dadosProjeto.falhasTimeouts;
    totalExecucoes += dadosProjeto.totalExecucoes;

    if (dadosProjeto.totalPassosExecutados !== null) {
      somaPassos += dadosProjeto.totalPassosExecutados;
      possuiPassos = true;
    }

    for (const ponto of dadosProjeto.pontos) {
      const chavePonto = ponto.dataCompleta?.trim() || ponto.rotulo;
      const existente = mapaPontos.get(chavePonto);

      if (existente) {
        existente.sucesso += ponto.sucesso;
        existente.falhas += ponto.falhas;
        existente.total += ponto.total;
      } else {
        mapaPontos.set(chavePonto, {
          rotulo: ponto.rotulo,
          ...(ponto.dataCompleta ? { dataCompleta: ponto.dataCompleta } : {}),
          sucesso: ponto.sucesso,
          falhas: ponto.falhas,
          total: ponto.total,
        });
      }
    }
  }

  const pontosBrutos = Array.from(mapaPontos.values());
  const todosPossuemDataValida =
    pontosBrutos.length > 1 &&
    pontosBrutos.every(
      (ponto) =>
        Boolean(ponto.dataCompleta) &&
        !Number.isNaN(Date.parse(ponto.dataCompleta as string))
    );

  const pontosOrdenados = todosPossuemDataValida
    ? [...pontosBrutos].sort(
        (a, b) =>
          Date.parse(a.dataCompleta as string) -
          Date.parse(b.dataCompleta as string)
      )
    : pontosBrutos;

  const picoTotal = pontosOrdenados.reduce(
    (maior, ponto) => Math.max(maior, ponto.total),
    0
  );

  const pontos: PontoHistoricoExecucao[] = pontosOrdenados.map((ponto) => ({
    ...ponto,
    ...(picoTotal > 0 && ponto.total === picoTotal
      ? { destaquePico: true }
      : {}),
  }));

  const taxaAderenciaTexto =
    totalExecucoes > 0
      ? formatarPercentualAderencia(
          (execucoesBemSucedidas / totalExecucoes) * 100
        )
      : "—";

  return {
    janelaDias: maiorJanelaDias > 0 ? maiorJanelaDias : dias,
    pontos,
    execucoesBemSucedidas,
    falhasTimeouts,
    totalExecucoes,
    totalPassosExecutados: possuiPassos ? somaPassos : null,
    taxaAderenciaTexto,
  };
}

export function useHistoricoExecucoesDashboard({
  projetoId = null,
  projetosEscopo,
  empresaId = null,
  dias,
  aguardandoProjeto = false,
}: UseHistoricoExecucoesDashboardParams) {
  const projetoIdValido =
    typeof projetoId === "number" && Number.isInteger(projetoId) && projetoId > 0
      ? projetoId
      : null;

  const empresaIdValido =
    typeof empresaId === "number" && Number.isInteger(empresaId) && empresaId > 0
      ? empresaId
      : null;

  const escopoProjetosSerializado = serializarProjetosEscopo(projetosEscopo);
  const projetosEscopoValidos = useMemo(
    () => desserializarProjetosEscopo(escopoProjetosSerializado),
    [escopoProjetosSerializado]
  );

  const modoTodosProjetos =
    projetoIdValido === null && projetosEscopoValidos.length > 0;

  const chaveAtual =
    projetoIdValido !== null
      ? `projeto:${projetoIdValido}:${empresaIdValido ?? 0}:${dias}`
      : modoTodosProjetos
        ? `todos:${gerarChaveProjetosEscopo(projetosEscopoValidos)}:${dias}`
        : null;

  const [estado, setEstado] = useState<EstadoRequisicaoHistorico>({
    chave: null,
    dados: null,
    erro: null,
  });
  const [recarregandoManual, setRecarregandoManual] = useState(false);

  const requestIdRef = useRef(0);
  const montadoRef = useRef(true);

  const executarRequisicao = useCallback(
    async (
      reqId: number,
      alvoProjetoId: number | null,
      alvoProjetosEscopo: ProjetoEscopoDashboard[],
      alvoEmpresaId: number | null,
      alvoDias: PeriodoHistoricoDias,
      alvoChave: string
    ) => {
      try {
        let dados: DadosHistoricoExecucoes;

        if (alvoProjetoId !== null) {
          dados = await consultarHistoricoProjeto(
            alvoProjetoId,
            alvoEmpresaId,
            alvoDias
          );
        } else {
          const resultadosPorProjeto = await consultarPorProjetosEscopo(
            alvoProjetosEscopo,
            (projeto) =>
              consultarHistoricoProjeto(
                projeto.id,
                projeto.empresaId ?? null,
                alvoDias
              )
          );

          dados = agregarHistoricosProjetos(
            resultadosPorProjeto.map((item) => item.resultado),
            alvoDias
          );
        }

        if (!montadoRef.current || reqId !== requestIdRef.current) return;

        setEstado({
          chave: alvoChave,
          dados,
          erro: null,
        });
      } catch (error) {
        if (!montadoRef.current || reqId !== requestIdRef.current) return;

        console.error(
          "Erro ao carregar histórico de execuções do dashboard:",
          error
        );
        setEstado({
          chave: alvoChave,
          dados: null,
          erro: extrairMensagemErroDashboard(
            error,
            alvoProjetoId !== null
              ? "Não foi possível carregar o histórico de execuções para este projeto."
              : "Não foi possível carregar o histórico de execuções dos projetos."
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

    if (chaveAtual === null) {
      return () => {
        montadoRef.current = false;
      };
    }

    const reqId = ++requestIdRef.current;
    void executarRequisicao(
      reqId,
      projetoIdValido,
      projetosEscopoValidos,
      empresaIdValido,
      dias,
      chaveAtual
    );

    return () => {
      montadoRef.current = false;
    };
  }, [
    chaveAtual,
    dias,
    empresaIdValido,
    executarRequisicao,
    projetoIdValido,
    projetosEscopoValidos,
  ]);

  const recarregar = useCallback(async () => {
    if (chaveAtual === null) return;

    const reqId = ++requestIdRef.current;
    setRecarregandoManual(true);
    await executarRequisicao(
      reqId,
      projetoIdValido,
      projetosEscopoValidos,
      empresaIdValido,
      dias,
      chaveAtual
    );
  }, [
    chaveAtual,
    dias,
    empresaIdValido,
    executarRequisicao,
    projetoIdValido,
    projetosEscopoValidos,
  ]);

  const chaveSincronizada = chaveAtual !== null && estado.chave === chaveAtual;
  const carregando =
    aguardandoProjeto ||
    (chaveAtual !== null && (!chaveSincronizada || recarregandoManual));

  return {
    dados: chaveSincronizada ? estado.dados : null,
    erro: chaveSincronizada ? estado.erro : null,
    carregando,
    recarregar,
  };
}
