export type StatusResultadoPasso = "PASSOU" | "NAO_PASSOU";

export type FiltroResultado = "TODOS" | StatusResultadoPasso;

export type TipoEvidenciaPasso = "antes" | "depois" | "unica";

export const ROTULOS_EVIDENCIA_PASSO = {
    antes: "Antes",
    depois: "Depois",
    unica: "Evidência",
} as const satisfies Record<TipoEvidenciaPasso, string>;

export type RotuloEvidenciaPasso =
    (typeof ROTULOS_EVIDENCIA_PASSO)[TipoEvidenciaPasso];

export interface EvidenciaImagemPasso {
    readonly tipo: TipoEvidenciaPasso;
    readonly label: RotuloEvidenciaPasso;
    readonly url: string;
}

export type ResultadoPasso = {
    id: string;
    numero: number;
    titulo: string;
    descricao?: string;
    status: StatusResultadoPasso;
    tempoExecucaoMs: number;
    tempoExecucaoLabel?: string;
    erroDetalhe?: string;
    tags?: string[];
    screenshotAntes?: string;
    screenshotDepois?: string;
    screenshot?: string;
};

export type DadosResultadoTeste = {
    passos: ResultadoPasso[];
};