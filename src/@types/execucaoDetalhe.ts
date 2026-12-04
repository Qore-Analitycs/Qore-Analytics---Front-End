import type { AvaliacaoDodDto } from "@/@types/playwright";

export interface ExecucaoDetalhe {
    execucaoId: number
    planoTesteId: number
    projetoId: number
    projetoNome: string
    titulo: string
    urlAlvo: string
    statusGeral: string
    statusDod: string
    criteriosMinimosAtingidos: boolean
    conformidadePercentual: number
    focoTeste: string
    impacto: string
    arquivosAlterados: string[]
    preCondicoes: string[]
    criteriosMinimosAceitacao: string[]
    matrizRastreabilidade: unknown[]
    commitInfo: CommitInfo
    iniciadoEm: string
    finalizadoEm: string
    duracaoTotalMs: number
    totalPassos: number
    passosAprovados: number
    passosFalhos: number
    passosCriterioMinimoTotal: number
    passosCriterioMinimoAprovados: number
    videoUrl: string
    liveUrl: string
    resumoExecucao: string
    executadoPor: ExecutadoPor
    avaliacaoDod: AvaliacaoDodDto | null
    logs: string[]
    passos: Passo[]
}

export interface CommitInfo {
    urlRepositorio: string
    hashCommit: string
    nomeBranch: string
    nomeAutor: string
    mensagem: string
}

export interface ExecutadoPor {
    id: string
    nome: string
    email: string
    cargo: string
    empresaId: number
    empresa: string
    assinandoComoTexto: string
}

export interface Passo {
    id: number
    codigo: string
    titulo: string
    tipo: string
    acao: string | null
    alvo: string | null
    dadosTeste: string | Record<string, unknown> | null
    descricao: string
    resultadoEsperado: string
    criterioMinimo: boolean
    status: string
    duracaoMs: number
    timestampRelativoMs: number
    diagnostico: string
    erro?: string
    screenshotAntesUrl?: string | null
    screenshotDepoisUrl?: string | null
    acoes: Ac[]
}

export interface Ac {
    iteracao: number
    acao: string
    target?: string
    valor?: string
    motivo: string
    sucesso: boolean
    erro?: string
}
