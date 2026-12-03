import type { AvaliacaoDodDto } from "@/@types/playwright";

export type Execucao = IExecucaoData[]

export interface IExecucaoData {
    execucaoId: number
    planoTesteId: number
    projetoId: number
    projetoNome: string
    tituloTeste: string
    urlAlvo: string
    focoTeste: string
    impacto: string
    statusTeste: string
    statusBadge: string
    statusDod?: string
    totalPassos: number
    passosAprovados: number
    passosFalhos: number
    taxaSucessoPercentual: number
    taxaSucessoTexto: string
    executadoPorId?: string
    executadoPorNome: string
    executadoPorCargo: string
    executadoPorEmail: string
    executadoPorResumo: string
    avaliacaoDod?: AvaliacaoDodDto | null
    assinaturaQaBase64?: string | null
    iniciadoEm: string
    finalizadoEm: string
    dataExecucao: string
    horaExecucao: string
    dataHoraExecucaoFormatada: string
    duracaoTotalMs: number
    duracaoFormatada: string
    passos: Passo[]
    logs: string[]
    relatorioUrl: string
    exportarRelatorioUrl: string
}

export interface Passo {
    numero: number
    codigo: string
    titulo: string
    status: string
    statusBadge: string
    criterioMinimo: boolean
    duracaoSegundosTexto: string
    erro?: string
}
