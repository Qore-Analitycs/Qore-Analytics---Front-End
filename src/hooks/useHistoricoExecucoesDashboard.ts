import { useCallback, useEffect, useRef, useState } from "react";
import type {
  HistoricoLatenciaDashboardDto,
  PeriodoHistoricoDias,
  PontoHistoricoLatenciaDto,
} from "@/@types/dashboard";
import {
  DashboardService,
  extrairMensagemErroDashboard,
} from "@/services/dashboardService";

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
    return `${taxaNumerica.toLocaleString("pt-BR", {
      minimumFractionDigits: Number.isInteger(taxaNumerica) ? 0 : 1,
      maximumFractionDigits: 1,
    })}%`;
  }

  if (totalExecucoes <= 0) {
    return "—";
  }

  const calculada = (execucoesBemSucedidas / totalExecucoes) * 100;
  return `${calculada.toLocaleString("pt-BR", {
    minimumFractionDigits: Number.isInteger(calculada) ? 0 : 1,
    maximumFractionDigits: 1,
  })}%`;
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

export function useHistoricoExecucoesDashboard({
  projetoId = null,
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

  const chaveAtual =
    projetoIdValido !== null
      ? `${projetoIdValido}:${empresaIdValido ?? 0}:${dias}`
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
      alvoProjetoId: number,
      alvoEmpresaId: number | null,
      alvoDias: PeriodoHistoricoDias,
      alvoChave: string
    ) => {
      try {
        const dados = await consultarHistoricoProjeto(
          alvoProjetoId,
          alvoEmpresaId,
          alvoDias
        );

        if (!montadoRef.current || reqId !== requestIdRef.current) return;

        setEstado({
          chave: alvoChave,
          dados,
          erro: null,
        });
      } catch (error) {
        if (!montadoRef.current || reqId !== requestIdRef.current) return;

        console.error(
          "Erro ao carregar histórico de execuções do projeto:",
          error
        );
        setEstado({
          chave: alvoChave,
          dados: null,
          erro: extrairMensagemErroDashboard(
            error,
            "Não foi possível carregar o histórico de execuções para este projeto."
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

    if (projetoIdValido === null || chaveAtual === null) {
      return () => {
        montadoRef.current = false;
      };
    }

    const reqId = ++requestIdRef.current;
    void executarRequisicao(
      reqId,
      projetoIdValido,
      empresaIdValido,
      dias,
      chaveAtual
    );

    return () => {
      montadoRef.current = false;
    };
  }, [chaveAtual, dias, empresaIdValido, executarRequisicao, projetoIdValido]);

  const recarregar = useCallback(async () => {
    if (projetoIdValido === null || chaveAtual === null) return;

    const reqId = ++requestIdRef.current;
    setRecarregandoManual(true);
    await executarRequisicao(
      reqId,
      projetoIdValido,
      empresaIdValido,
      dias,
      chaveAtual
    );
  }, [chaveAtual, dias, empresaIdValido, executarRequisicao, projetoIdValido]);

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
