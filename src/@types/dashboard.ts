export type StatusAmbienteDashboard = "saudavel" | "alerta" | "operacional";

export type FiltroStatusExecucaoDashboard =
  | "todas"
  | "aprovadas"
  | "com_falha"
  | "Todas"
  | "Aprovadas"
  | "Com falha"
  | "aprovada"
  | "falhou"
  | "em_execucao";

/**
 * Query params comuns suportados pelos endpoints de Dashboard.
 * Chaves vazias ou undefined são omitidas antes do envio na requisição.
 */
export interface FiltrosDashboard {
  projetoId?: number | null;
  empresaId?: number | null;
  usuarioId?: string;
  periodo?: string;
}

/**
 * Opções suportadas de janela em dias para o histórico de execuções.
 */
export type PeriodoHistoricoDias = 30 | 15 | 7;

/**
 * Representa um projeto elegível no escopo de consultas agregadas do Dashboard.
 */
export interface ProjetoEscopoDashboard {
  id: number;
  nome?: string;
  empresaId?: number | null;
}

/**
 * Query params aceitos por GET /api/Dashboard/monitoramento.
 */
export interface FiltrosDashboardMonitoramento extends FiltrosDashboard {
  apenasAtivos?: boolean;
  dias?: number | null;
}

/**
 * Query params aceitos por GET /api/Dashboard/historico-latencia.
 */
export interface FiltrosHistoricoLatencia extends FiltrosDashboard {
  dias?: number | null;
  janela?: string;
  agrupamento?: string;
}

/**
 * Query params aceitos por GET /api/Dashboard/execucoes-recentes.
 */
export interface FiltrosExecucoesRecentes extends FiltrosDashboard {
  dias?: number | null;
  status?: FiltroStatusExecucaoDashboard | string;
  limite?: number;
}

/**
 * Métricas agregadas retornadas por GET /api/Dashboard ou dentro de monitoramento.
 */
export interface ResumoMetricasDashboardDto {
  projetoId?: number | null;
  projetoNome?: string;
  totalExecucoes?: number;
  execucoesAprovadas?: number;
  execucoesFalhas?: number;
  taxaAderencia?: number;
  taxaAderenciaPercentual?: number;
  taxaAderenciaTexto?: string;
  latenciaMediaMs?: number;
  latenciaP90Ms?: number;
  capacidadeMaxima?: string;
}

/**
 * Item de ambiente/projeto retornado em monitoramento do Dashboard.
 */
export interface AmbienteMonitoradoDashboardDto {
  id?: string | number;
  projetoId: number;
  projetoNome?: string;
  titulo?: string;
  subtitulo?: string;
  empresa?: string;
  urlAlvo?: string | null;
  status?: string;
  statusTexto?: string;
  variante?: StatusAmbienteDashboard;
  ativo?: boolean;
  taxaAderencia?: number;
  taxaAderenciaPercentual?: number;
  taxaAderenciaTexto?: string;
  latenciaMs?: number;
  detalheSecundario?: string;
  endpointsAtivos?: number;
  totalUsuarios?: number;
}

/**
 * Ponto temporal retornado por GET /api/Dashboard/historico-latencia.
 */
export interface PontoHistoricoLatenciaDto {
  rotulo?: string;
  data?: string;
  dataFormatada?: string;
  diaFormatado?: string;
  dia?: string;
  horario?: string;
  label?: string;
  dataReferencia?: string;
  dataHora?: string;
  sucesso?: number;
  execucoesBemSucedidas?: number;
  bemSucedidas?: number;
  aprovadas?: number;
  quantidadeSucesso?: number;
  passaram?: number;
  falhas?: number;
  falhasTimeouts?: number;
  falhasETimeouts?: number;
  reprovadas?: number;
  quantidadeFalhas?: number;
  erros?: number;
  totalExecucoes?: number;
  totalTestes?: number;
  total?: number;
  quantidade?: number;
  totalPassosExecutados?: number;
  destaquePico?: boolean;
}

/**
 * Resposta de GET /api/Dashboard/historico-latencia
 * e do bloco historicoExecucoesLatencia em /api/Dashboard/monitoramento e /api/Dashboard.
 */
export interface HistoricoLatenciaDashboardDto {
  projetoId?: number | null;
  empresaId?: number | null;
  janelaDias?: number;
  opcoesPeriodoDias?: number[];
  execucoesBemSucedidas?: number;
  falhasTimeouts?: number;
  totalPassosExecutados?: number;
  totalExecucoes?: number;
  totalTestes?: number;
  pontos?: PontoHistoricoLatenciaDto[];
  pontosDiarios?: PontoHistoricoLatenciaDto[];
  dados?: PontoHistoricoLatenciaDto[];
  itens?: PontoHistoricoLatenciaDto[];
  totalSucesso?: number | string;
  totalFalhas?: number | string;
  taxaAderencia?: number | string;
  taxaAderenciaPercentual?: number;
  taxaAderenciaTexto?: string;
}

/**
 * Contadores retornados em GET /api/Dashboard/execucoes-recentes.
 */
export interface ContadoresExecucoesRecentesDto {
  todas?: number;
  aprovadas?: number;
  comFalha?: number;
  emExecucao?: number;
}

/**
 * Item retornado por GET /api/Dashboard/execucoes-recentes.
 */
export interface ExecucaoRecenteDashboardDto {
  id?: string | number;
  execucaoId?: string | number;
  planoTesteId?: string | number;
  projetoId?: number;
  projetoNome?: string;
  suite?: string;
  suiteNome?: string;
  tituloTeste?: string;
  tipo?: string;
  buildReferencia?: string;
  subtitulo?: string;
  suiteSubtitulo?: string;
  focoTeste?: string;
  status?: string;
  statusCodigo?: string | number;
  statusTeste?: string;
  statusLabel?: string;
  statusBadge?: string;
  testesAprovados?: number;
  testesPassaram?: number;
  passosAprovados?: number;
  testesTotal?: number;
  totalPassos?: number;
  testesTexto?: string;
  duracao?: string;
  duracaoFormatada?: string;
  duracaoMs?: number;
  duracaoTotalMs?: number;
  iniciadoEm?: string;
  inicioRelativo?: string;
  dataHoraExecucaoFormatada?: string;
  urlAlvo?: string | null;
  relatorioUrl?: string | null;
}

/**
 * Resposta de GET /api/Dashboard/execucoes-recentes
 * e do bloco execucoesRecentes em /api/Dashboard/monitoramento e /api/Dashboard.
 */
export interface ExecucoesRecentesResponseDto {
  titulo?: string;
  subtitulo?: string;
  atualizadoTexto?: string;
  projetoIdFiltro?: number | null;
  empresaIdFiltro?: number | null;
  perfilUsuario?: string | null;
  statusFiltro?: string | null;
  limite?: number;
  contadores?: ContadoresExecucoesRecentesDto;
  projetoId?: number | null;
  itens?: ExecucaoRecenteDashboardDto[];
  execucoes?: ExecucaoRecenteDashboardDto[];
  execucoesRecentes?:
    | ExecucaoRecenteDashboardDto[]
    | ExecucoesRecentesResponseDto;
  totalItens?: number;
  atualizadoEm?: string;
}

/**
 * Resposta consolidada de GET /api/Dashboard/monitoramento.
 */
export interface DashboardMonitoramentoDto {
  projetoId?: number | null;
  resumo?: ResumoMetricasDashboardDto;
  ambientes?: AmbienteMonitoradoDashboardDto[];
  ambientesMonitorados?: AmbienteMonitoradoDashboardDto[];
  projetos?: AmbienteMonitoradoDashboardDto[];
  historicoExecucoesLatencia?: HistoricoLatenciaDashboardDto;
  historicoLatencia?:
  | HistoricoLatenciaDashboardDto
  | PontoHistoricoLatenciaDto[];
  execucoesRecentes?:
    | ExecucaoRecenteDashboardDto[]
    | ExecucoesRecentesResponseDto;
}

/**
 * Resposta consolidada de GET /api/Dashboard.
 */
export interface DashboardResumoResponseDto {
  projetoId?: number | null;
  resumo?: ResumoMetricasDashboardDto;
  taxaAderencia?: number;
  taxaAderenciaPercentual?: number;
  taxaAderenciaTexto?: string;
  totalExecucoes?: number;
  execucoesAprovadas?: number;
  execucoesFalhas?: number;
  historicoExecucoesLatencia?: HistoricoLatenciaDashboardDto;
  ambientesMonitorados?: AmbienteMonitoradoDashboardDto[];
  execucoesRecentes?:
    | ExecucaoRecenteDashboardDto[]
    | ExecucoesRecentesResponseDto;
}

/**
 * Estrutura flexível retornada por GET /api/Autenticacao/me.
 */
export interface UsuarioSessaoMe {
  id?: string;
  Id?: string;
  usuarioId?: string;
  UsuarioId?: string;
  nome?: string;
  Nome?: string;
  email?: string;
  Email?: string;
  cargo?: string | { id?: number; nome?: string } | null;
  Cargo?: string | { id?: number; nome?: string } | null;
  projetoId?: number | null;
  ProjetoId?: number | null;
  projetosIds?: number[];
  ProjetosIds?: number[];
  projetos?: Array<
    number | { id?: number; Id?: number; projetoId?: number; ProjetoId?: number }
  >;
  Projetos?: Array<
    number | { id?: number; Id?: number; projetoId?: number; ProjetoId?: number }
  >;
}

