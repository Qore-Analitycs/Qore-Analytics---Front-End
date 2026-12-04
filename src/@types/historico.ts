import type { AvaliacaoDodDto } from "@/@types/playwright";

/**
 * Passo individual retornado dentro de uma execução em GET /api/Playwright/historico.
 */
export interface HistoricoPassoExecucao {
  id?: string | number;
  ordem?: number;
  numero?: number;
  titulo?: string;
  acao?: string;
  descricao?: string;
  dadoEntrada?: string;
  resultadoEsperado?: string;
  status?: string;
  aprovado?: boolean;
  duracaoMs?: number;
  tempoExecucaoMs?: number;
  erro?: string | null;
  erroDetalhe?: string | null;
  [chave: string]: unknown;
}

/**
 * Registro de log retornado dentro de uma execução em GET /api/Playwright/historico.
 */
export interface HistoricoLogExecucao {
  id?: string | number;
  timestamp?: string;
  nivel?: string;
  mensagem?: string;
  [chave: string]: unknown;
}

/**
 * Item retornado no array de GET /api/Playwright/historico.
 */
export interface HistoricoExecucao {
  execucaoId: number | string;
  planoTesteId: number | string;
  projetoId: number;
  projetoNome: string;
  tituloTeste: string;
  urlAlvo: string;
  focoTeste: string;
  impacto: string;
  statusTeste: string;
  statusBadge: string;
  statusDod?: string;
  totalPassos: number;
  passosAprovados: number;
  passosFalhos: number;
  taxaSucessoPercentual: number;
  taxaSucessoTexto: string;
  executadoPorId: string;
  executadoPorNome: string;
  executadoPorCargo: string;
  executadoPorEmail: string;
  executadoPorResumo: string;
  avaliacaoDod?: AvaliacaoDodDto | null;
  assinaturaQaBase64?: string | null;
  iniciadoEm: string;
  finalizadoEm: string | null;
  dataExecucao: string;
  horaExecucao: string;
  dataHoraExecucaoFormatada: string;
  duracaoTotalMs: number;
  duracaoFormatada: string;
  passos: HistoricoPassoExecucao[];
  logs: Array<HistoricoLogExecucao | string>;
  relatorioUrl: string | null;
  exportarRelatorioUrl: string | null;
}

/**
 * Query params aceitos pelo endpoint GET /api/Playwright/historico.
 */
export interface FiltrosHistorico {
  projetoId?: number;
  usuarioId?: string;
}

/**
 * Valores em string coletados pelo FiltroPesquisa na variante padrão/histórico.
 */
export interface FiltrosHistoricoFormulario {
  busca?: string;
  status?: string;
  periodo?: string;
  responsavel?: string;
  projeto?: string;
}

/**
 * Filtros complementares aplicados localmente sobre a lista retornada por GET /api/Playwright/historico.
 */
export interface FiltrosHistoricoLocais {
  busca?: string;
  projetoId?: number;
  responsavel?: string;
  status?: string;
  periodo?: string;
}

/**
 * Resposta alternativa caso o backend envolva a lista em um objeto paginado.
 */
export interface RespostaListaHistorico {
  itens: HistoricoExecucao[];
}
