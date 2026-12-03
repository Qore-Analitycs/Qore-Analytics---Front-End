import { useMemo } from "react";
import type { HistoricoExecucao } from "@/@types/historico";
import { useHistorico } from "@/hooks/useHistorico";
import { resolverStatusHistorico } from "@/services/historicoService";

export interface MetricasTestesCalculadas {
  totalTestesExecutados: number;
  testesAprovados: number;
  falhasDetectadas: number;
  coberturaPercentual: number;
  totalFormatado: string;
  aprovadosFormatado: string;
  falhasFormatado: string;
  coberturaFormatada: string;
}

export interface UseMetricasTestesOptions {
  /** Lista explícita de execuções (ex.: já filtrada pela página de histórico). */
  itens?: HistoricoExecucao[];
  /** Estado de carregamento externo quando `itens` é fornecido. */
  carregando?: boolean;
}

export interface UseMetricasTestesResult {
  metricas: MetricasTestesCalculadas;
  carregando: boolean;
}

const formatarInteiroPtBr = (valor: number): string =>
  new Intl.NumberFormat("pt-BR").format(valor);

const formatarPercentualPtBr = (percentual: number): string =>
  `${percentual.toFixed(1).replace(".", ",")}%`;

export function calcularMetricasTestes(
  execucoes: readonly HistoricoExecucao[]
): MetricasTestesCalculadas {
  let testesAprovados = 0;
  let falhasDetectadas = 0;
  let totalPassos = 0;
  let passosAprovados = 0;

  for (const item of execucoes) {
    const status = resolverStatusHistorico(item.statusTeste, item.statusBadge);
    if (status === "Sucesso") {
      testesAprovados += 1;
    } else if (status === "Falha") {
      falhasDetectadas += 1;
    }

    totalPassos += Number(item.totalPassos) || 0;
    passosAprovados += Number(item.passosAprovados) || 0;
  }

  const totalTestesExecutados = execucoes.length;
  const coberturaPercentual =
    totalPassos > 0
      ? (passosAprovados / totalPassos) * 100
      : totalTestesExecutados > 0
        ? (testesAprovados / totalTestesExecutados) * 100
        : 0;

  return {
    totalTestesExecutados,
    testesAprovados,
    falhasDetectadas,
    coberturaPercentual,
    totalFormatado: formatarInteiroPtBr(totalTestesExecutados),
    aprovadosFormatado: formatarInteiroPtBr(testesAprovados),
    falhasFormatado: formatarInteiroPtBr(falhasDetectadas),
    coberturaFormatada: formatarPercentualPtBr(coberturaPercentual),
  };
}

/**
 * Consome os indicadores dos cards de métricas de testes a partir do histórico real da API.
 */
export function useMetricasTestes(
  opcoes?: UseMetricasTestesOptions
): UseMetricasTestesResult {
  const usaListaExterna = opcoes?.itens !== undefined;
  const { historico, carregando: carregandoInterno } = useHistorico({
    carregarAutomaticamente: !usaListaExterna,
  });

  const listaBase = usaListaExterna ? opcoes.itens! : historico;
  const carregando = usaListaExterna
    ? Boolean(opcoes?.carregando)
    : carregandoInterno && historico.length === 0;

  const metricas = useMemo(
    () => calcularMetricasTestes(listaBase),
    [listaBase]
  );

  return { metricas, carregando };
}
