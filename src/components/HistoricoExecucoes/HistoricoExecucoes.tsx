import React, { useState } from "react";
import { AlertCircle, BarChart3, Loader2, RefreshCw } from "lucide-react";
import {
    Area,
    AreaChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import type {
    PeriodoHistoricoDias,
    ProjetoEscopoDashboard,
} from "@/@types/dashboard";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import {
    useHistoricoExecucoesDashboard,
    type PontoHistoricoExecucao,
} from "@/hooks/useHistoricoExecucoesDashboard";
import styles from "./HistoricoExecucoes.module.css";

export type { PontoHistoricoExecucao };

export type HistoricoExecucoesProps = {
    projetoId?: number | null;
    projetosEscopo?: ProjetoEscopoDashboard[];
    projetoNome?: string | null;
    empresaId?: number | null;
    aguardandoProjeto?: boolean;
    diasInicial?: PeriodoHistoricoDias;
};

const OPCOES_PERIODO: Array<{ valor: PeriodoHistoricoDias; rotulo: string }> = [
    { valor: 30, rotulo: "30 dias" },
    { valor: 15, rotulo: "15 dias" },
    { valor: 7, rotulo: "7 dias" },
];

const formatarTickY = (valor: number) => {
    if (valor === 0) return "0";
    if (valor >= 1000) {
        const emMilhares = valor / 1000;
        return `${Number.isInteger(emMilhares) ? emMilhares : emMilhares.toFixed(1)}k`;
    }
    return String(valor);
};

type DotProps = {
    cx?: number;
    cy?: number;
    payload?: PontoHistoricoExecucao;
    cor: string;
};

const PontoExecucao = ({ cx, cy, payload, cor }: DotProps) => {
    if (cx === undefined || cy === undefined) return null;

    if (payload?.destaquePico) {
        return (
            <g>
                <circle
                    cx={cx}
                    cy={cy}
                    r={8}
                    fill={cor}
                    fillOpacity={0.22}
                />
                <circle
                    cx={cx}
                    cy={cy}
                    r={4.5}
                    fill="#FFFFFF"
                    stroke={cor}
                    strokeWidth={2.5}
                />
            </g>
        );
    }

    return (
        <circle
            cx={cx}
            cy={cy}
            r={3}
            fill={cor}
            stroke="#FFFFFF"
            strokeWidth={1.5}
        />
    );
};

type CustomTooltipProps = {
    active?: boolean;
    payload?: Array<{
        payload: PontoHistoricoExecucao;
    }>;
    label?: string;
};

const TooltipCustomizado = ({ active, payload, label }: CustomTooltipProps) => {
    if (!active || !payload || payload.length === 0) return null;

    const ponto = payload[0].payload;
    const tituloPeriodo = ponto.dataCompleta || label || "Período";

    return (
        <div className={styles.tooltipCard}>
            <span className={styles.tooltipData}>{tituloPeriodo}</span>
            <div className={styles.tooltipLinha}>
                <span className={styles.tooltipRotulo}>
                    <span
                        className={`${styles.pontoIndicador} ${styles.pontoLaranja}`}
                    />
                    Bem-Sucedidas:
                </span>
                <span className={styles.tooltipValor}>
                    {ponto.sucesso.toLocaleString("pt-BR")}
                </span>
            </div>
            <div className={styles.tooltipLinha}>
                <span className={styles.tooltipRotulo}>
                    <span
                        className={`${styles.pontoIndicador} ${styles.pontoVermelho}`}
                    />
                    Falhas / Timeouts:
                </span>
                <span className={styles.tooltipValor}>
                    {ponto.falhas.toLocaleString("pt-BR")}
                </span>
            </div>
            <div className={styles.tooltipLinha}>
                <span className={styles.tooltipRotulo}>Total de testes:</span>
                <span className={styles.tooltipValor}>
                    {ponto.total.toLocaleString("pt-BR")}
                </span>
            </div>
        </div>
    );
};

export default function HistoricoExecucoes({
    projetoId = null,
    projetosEscopo,
    projetoNome = null,
    empresaId = null,
    aguardandoProjeto = false,
    diasInicial = 30,
}: HistoricoExecucoesProps) {
    const [diasSelecionados, setDiasSelecionados] =
        useState<PeriodoHistoricoDias>(diasInicial);

    const { dados, erro, carregando, recarregar } =
        useHistoricoExecucoesDashboard({
            projetoId,
            projetosEscopo,
            empresaId,
            dias: diasSelecionados,
            aguardandoProjeto,
        });

    const totalSucesso = dados?.execucoesBemSucedidas ?? 0;
    const totalFalhas = dados?.falhasTimeouts ?? 0;
    const totalExecucoes = dados?.totalExecucoes ?? 0;
    const totalPassos = dados?.totalPassosExecutados ?? null;
    const taxaAderenciaTexto = dados?.taxaAderenciaTexto ?? "—";
    const pontos = dados?.pontos ?? [];

    const possuiProjetoEspecifico =
        typeof projetoId === "number" && Number.isInteger(projetoId) && projetoId > 0;
    const modoTodosProjetos =
        !possuiProjetoEspecifico &&
        Array.isArray(projetosEscopo) &&
        projetosEscopo.length > 0;
    const possuiEscopoConsulta = possuiProjetoEspecifico || modoTodosProjetos;

    const possuiDadosGrafico =
        pontos.length > 0 &&
        (totalExecucoes > 0 ||
            pontos.some((item) => item.sucesso > 0 || item.falhas > 0 || item.total > 0));

    const subtituloTexto = projetoNome?.trim()
        ? `Quantidade de testes realizados em ${projetoNome.trim()} nos últimos ${diasSelecionados} dias`
        : modoTodosProjetos
            ? `Quantidade de testes realizados em todos os projetos nos últimos ${diasSelecionados} dias`
            : `Quantidade de testes realizados nos últimos ${diasSelecionados} dias`;

    return (
        <Card
            className={styles.cardContainer}
            data-projeto-id={projetoId ?? undefined}
        >
            <CardHeader className={styles.cabecalho}>
                <div className={styles.cabecalhoTopo}>
                    <div className={styles.titulosWrapper}>
                        <CardTitle className={styles.titulo}>
                            Histórico de Execuções
                        </CardTitle>
                        <CardDescription className={styles.subtitulo}>
                            {subtituloTexto}
                        </CardDescription>
                    </div>

                    <div
                        className={styles.abasPeriodo}
                        role="tablist"
                        aria-label="Filtrar histórico por período em dias"
                    >
                        {OPCOES_PERIODO.map((opcao) => {
                            const ativa = diasSelecionados === opcao.valor;
                            return (
                                <button
                                    key={opcao.valor}
                                    type="button"
                                    role="tab"
                                    aria-selected={ativa}
                                    className={`${styles.btnPeriodo} ${ativa ? styles.btnPeriodoAtivo : ""
                                        }`}
                                    onClick={() =>
                                        setDiasSelecionados(opcao.valor)
                                    }
                                >
                                    {opcao.rotulo}
                                </button>
                            );
                        })}
                    </div>
                </div>

                <div className={styles.barraLegenda}>
                    <div className={styles.indicadoresEsquerda}>
                        <div className={styles.itemLegenda}>
                            <span
                                className={`${styles.pontoIndicador} ${styles.pontoLaranja}`}
                                aria-hidden="true"
                            />
                            <span>
                                Execuções Bem-Sucedidas{" "}
                                <strong className={styles.valorDestaque}>
                                    ({totalSucesso.toLocaleString("pt-BR")})
                                </strong>
                            </span>
                        </div>

                        <div className={styles.itemLegenda}>
                            <span
                                className={`${styles.pontoIndicador} ${styles.pontoVermelho}`}
                                aria-hidden="true"
                            />
                            <span>
                                Falhas / Timeouts{" "}
                                <strong className={styles.valorDestaque}>
                                    ({totalFalhas.toLocaleString("pt-BR")})
                                </strong>
                            </span>
                        </div>
                    </div>

                    <div className={styles.referenciaDireita}>
                        <span>
                            Total de testes realizados:{" "}
                            <strong className={styles.valorDestaque}>
                                {totalExecucoes.toLocaleString("pt-BR")}
                            </strong>
                        </span>
                    </div>
                </div>
            </CardHeader>

            <CardContent className={styles.conteudo}>
                <div className={styles.graficoWrapper}>
                    {carregando ? (
                        <div
                            className={styles.estadoGrafico}
                            role="status"
                            aria-live="polite"
                        >
                            <Loader2
                                size={26}
                                className={styles.iconeCarregando}
                                aria-hidden="true"
                            />
                            <p className={styles.textoEstado}>
                                Carregando histórico de execuções...
                            </p>
                        </div>
                    ) : !possuiEscopoConsulta ? (
                        <div className={styles.estadoGrafico}>
                            <BarChart3
                                size={26}
                                className={styles.iconeVazio}
                                aria-hidden="true"
                            />
                            <p className={styles.textoEstado}>
                                Nenhum projeto disponível.
                            </p>
                            <span className={styles.subtextoEstado}>
                                Selecione um projeto em Ambientes Monitorados
                                para visualizar os testes realizados.
                            </span>
                        </div>
                    ) : erro ? (
                        <div
                            className={`${styles.estadoGrafico} ${styles.estadoGraficoErro}`}
                            role="alert"
                        >
                            <AlertCircle
                                size={26}
                                className={styles.iconeErro}
                                aria-hidden="true"
                            />
                            <p className={styles.textoEstado}>{erro}</p>
                            <button
                                type="button"
                                className={styles.btnTentarNovamente}
                                onClick={() => void recarregar()}
                            >
                                <RefreshCw size={14} aria-hidden="true" />
                                Tentar novamente
                            </button>
                        </div>
                    ) : !possuiDadosGrafico ? (
                        <div className={styles.estadoGrafico}>
                            <BarChart3
                                size={26}
                                className={styles.iconeVazio}
                                aria-hidden="true"
                            />
                            <p className={styles.textoEstado}>
                                Nenhuma execução registrada nos últimos{" "}
                                {diasSelecionados} dias.
                            </p>
                            <span className={styles.subtextoEstado}>
                                {modoTodosProjetos
                                    ? "Altere a janela de dias ou selecione um projeto específico em Ambientes Monitorados."
                                    : "Altere a janela de dias ou selecione outro projeto em Ambientes Monitorados."}
                            </span>
                        </div>
                    ) : (
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart
                                data={pontos}
                                margin={{
                                    top: 14,
                                    right: 16,
                                    left: -12,
                                    bottom: 4,
                                }}
                            >
                                <defs>
                                    <linearGradient
                                        id="gradienteSucesso"
                                        x1="0"
                                        y1="0"
                                        x2="0"
                                        y2="1"
                                    >
                                        <stop
                                            offset="5%"
                                            stopColor="#E87A11"
                                            stopOpacity={0.34}
                                        />
                                        <stop
                                            offset="95%"
                                            stopColor="#E87A11"
                                            stopOpacity={0.02}
                                        />
                                    </linearGradient>
                                    <linearGradient
                                        id="gradienteFalhas"
                                        x1="0"
                                        y1="0"
                                        x2="0"
                                        y2="1"
                                    >
                                        <stop
                                            offset="5%"
                                            stopColor="#DC2626"
                                            stopOpacity={0.28}
                                        />
                                        <stop
                                            offset="95%"
                                            stopColor="#DC2626"
                                            stopOpacity={0.02}
                                        />
                                    </linearGradient>
                                </defs>

                                <CartesianGrid
                                    strokeDasharray="3 3"
                                    vertical={false}
                                    stroke="#E2E8F0"
                                />

                                <XAxis
                                    dataKey="rotulo"
                                    minTickGap={24}
                                    interval="preserveStartEnd"
                                    axisLine={{ stroke: "#CBD5E1" }}
                                    tickLine={false}
                                    tick={{
                                        fill: "#64748B",
                                        fontSize: 13,
                                        fontFamily: "Montserrat, sans-serif",
                                    }}
                                    dy={8}
                                />

                                <YAxis
                                    allowDecimals={false}
                                    domain={[0, "auto"]}
                                    tickFormatter={formatarTickY}
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{
                                        fill: "#64748B",
                                        fontSize: 13,
                                        fontFamily: "Montserrat, sans-serif",
                                    }}
                                />

                                <Tooltip content={<TooltipCustomizado />} />

                                <Area
                                    type="monotone"
                                    dataKey="sucesso"
                                    stroke="#E87A11"
                                    strokeWidth={2.5}
                                    fillOpacity={1}
                                    fill="url(#gradienteSucesso)"
                                    dot={(props) => (
                                        <PontoExecucao
                                            key={`dot-sucesso-${props.index}`}
                                            cx={props.cx}
                                            cy={props.cy}
                                            payload={props.payload}
                                            cor="#E87A11"
                                        />
                                    )}
                                    activeDot={{
                                        r: 6,
                                        stroke: "#FFFFFF",
                                        strokeWidth: 2,
                                        fill: "#E87A11",
                                    }}
                                />

                                <Area
                                    type="monotone"
                                    dataKey="falhas"
                                    stroke="#DC2626"
                                    strokeWidth={2}
                                    fillOpacity={1}
                                    fill="url(#gradienteFalhas)"
                                    dot={(props) => (
                                        <PontoExecucao
                                            key={`dot-falhas-${props.index}`}
                                            cx={props.cx}
                                            cy={props.cy}
                                            payload={props.payload}
                                            cor="#DC2626"
                                        />
                                    )}
                                    activeDot={{
                                        r: 5,
                                        stroke: "#FFFFFF",
                                        strokeWidth: 2,
                                        fill: "#DC2626",
                                    }}
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    )}
                </div>

                <footer className={styles.rodape}>
                    <span className={styles.textoRodape}>
                        {totalPassos !== null ? (
                            <>
                                Passos executados no período:{" "}
                                <strong className={styles.destaqueRodape}>
                                    {totalPassos.toLocaleString("pt-BR")}
                                </strong>
                            </>
                        ) : (
                            <>
                                Janela selecionada:{" "}
                                <strong className={styles.destaqueRodape}>
                                    Últimos {diasSelecionados} dias
                                </strong>
                            </>
                        )}
                    </span>
                    <span className={styles.textoRodape}>
                        Taxa de Aderência:{" "}
                        <strong className={styles.destaqueRodape}>
                            {taxaAderenciaTexto}
                        </strong>
                    </span>
                </footer>
            </CardContent>
        </Card>
    );
}
