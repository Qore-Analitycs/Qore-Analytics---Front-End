import React, { useState } from "react";
import {
    AlertCircle,
    AlertTriangle,
    Check,
    Clock,
    History,
    Loader2,
    RefreshCw,
} from "lucide-react";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import {
    useExecucoesRecentesDashboard,
    type ContadoresExecucoesRecentes,
    type FiltroExecucao,
    type ItemExecucao,
    type StatusExecucao,
} from "@/hooks/useExecucoesRecentesDashboard";
import styles from "./ExecucoesRecentes.module.css";

export type {
    ContadoresExecucoesRecentes,
    FiltroExecucao,
    ItemExecucao,
    StatusExecucao,
};

export type ExecucoesRecentesProps = {
    projetoId?: number | null;
    projetoNome?: string | null;
    empresaId?: number | null;
    dias?: number | null;
    usuarioId?: string | null;
    aguardandoProjeto?: boolean;
    limite?: number;
    execucoes?: ItemExecucao[];
    titulo?: string;
    subtitulo?: string;
    filtroInicial?: FiltroExecucao;
};

type OpcaoAbaFiltro = {
    valor: FiltroExecucao;
    rotulo: string;
    chaveContador: keyof Pick<
        ContadoresExecucoesRecentes,
        "todas" | "aprovadas" | "comFalha"
    >;
};

const OPCOES_ABAS: OpcaoAbaFiltro[] = [
    { valor: "todas", rotulo: "Todas", chaveContador: "todas" },
    { valor: "aprovadas", rotulo: "Aprovadas", chaveContador: "aprovadas" },
    { valor: "com_falha", rotulo: "Com falha", chaveContador: "comFalha" },
];

const MAPA_CLASSES_ICONE: Record<StatusExecucao, string> = {
    aprovada: styles.iconeAprovada,
    falhou: styles.iconeFalhou,
    em_execucao: styles.iconeEmExecucao,
};

const MAPA_CLASSES_BADGE: Record<StatusExecucao, string> = {
    aprovada: styles.badgeAprovada,
    falhou: styles.badgeFalhou,
    em_execucao: styles.badgeEmExecucao,
};

const renderIconeStatus = (status: StatusExecucao) => {
    switch (status) {
        case "aprovada":
            return <Check size={18} strokeWidth={2.5} />;
        case "falhou":
            return <AlertTriangle size={18} strokeWidth={2.2} />;
        case "em_execucao":
            return <Clock size={18} strokeWidth={2.2} />;
        default:
            return null;
    }
};

const comporSubtituloExibido = ({
    modoEstatico,
    subtituloApi,
    atualizadoTextoApi,
    subtituloProp,
    projetoNome,
    possuiProjeto,
    carregando,
}: {
    modoEstatico: boolean;
    subtituloApi: string | null;
    atualizadoTextoApi: string | null;
    subtituloProp?: string;
    projetoNome?: string | null;
    possuiProjeto: boolean;
    carregando: boolean;
}): string => {
    if (modoEstatico) {
        return (
            subtituloProp?.trim() ||
            "Últimas 6 execuções dos pipelines de teste"
        );
    }

    if (subtituloApi && atualizadoTextoApi) {
        if (
            subtituloApi
                .toLowerCase()
                .includes(atualizadoTextoApi.toLowerCase())
        ) {
            return subtituloApi;
        }
        return atualizadoTextoApi.startsWith("(")
            ? `${subtituloApi} ${atualizadoTextoApi}`
            : `${subtituloApi} (${atualizadoTextoApi})`;
    }

    if (subtituloApi) {
        return subtituloApi;
    }

    if (atualizadoTextoApi) {
        const base = projetoNome?.trim()
            ? `Últimas execuções de ${projetoNome.trim()}`
            : "Últimas 6 execuções dos pipelines de teste";
        return atualizadoTextoApi.startsWith("(")
            ? `${base} ${atualizadoTextoApi}`
            : `${base} (${atualizadoTextoApi})`;
    }

    if (!carregando && !possuiProjeto) {
        return "Selecione um projeto em Ambientes Monitorados para visualizar as execuções recentes";
    }

    if (projetoNome?.trim()) {
        return `Últimas 6 execuções dos pipelines de teste em ${projetoNome.trim()}`;
    }

    return (
        subtituloProp?.trim() || "Últimas 6 execuções dos pipelines de teste"
    );
};

const renderCelulaTestes = (item: ItemExecucao) => {
    const textoLimpo = item.testesTexto?.trim();
    if (textoLimpo) {
        const matchFracao = textoLimpo.match(/^(\d+)\s*\/\s*(\d+)$/);
        if (matchFracao) {
            const [, aprovados, total] = matchFracao;
            return (
                <>
                    <strong className={styles.testesPassaram}>
                        {aprovados}
                    </strong>
                    <span className={styles.testesTotal}> / {total}</span>
                </>
            );
        }

        return <span className={styles.testesTextoSimples}>{textoLimpo}</span>;
    }

    if (item.testesPassaram !== null && item.testesTotal !== null) {
        return (
            <>
                <strong className={styles.testesPassaram}>
                    {item.testesPassaram}
                </strong>
                <span className={styles.testesTotal}>
                    {" "}
                    / {item.testesTotal}
                </span>
            </>
        );
    }

    if (item.testesPassaram !== null) {
        return (
            <strong className={styles.testesPassaram}>
                {item.testesPassaram}
            </strong>
        );
    }

    return <span className={styles.testesTotal}>—</span>;
};

export default function ExecucoesRecentes({
    projetoId = null,
    projetoNome = null,
    empresaId = null,
    dias = null,
    usuarioId = null,
    aguardandoProjeto = false,
    limite = 6,
    execucoes,
    titulo,
    subtitulo,
    filtroInicial = "todas",
}: ExecucoesRecentesProps) {
    const [filtroAtivo, setFiltroAtivo] =
        useState<FiltroExecucao>(filtroInicial);

    const modoEstatico = execucoes !== undefined;

    const {
        dados,
        tituloApi,
        subtituloApi,
        atualizadoTextoApi,
        contadores,
        erro,
        carregando,
        recarregar,
    } = useExecucoesRecentesDashboard({
        projetoId,
        empresaId,
        dias,
        usuarioId,
        filtro: filtroAtivo,
        limite,
        aguardandoProjeto,
        habilitado: !modoEstatico,
    });

    const possuiProjeto =
        modoEstatico ||
        (typeof projetoId === "number" &&
            Number.isInteger(projetoId) &&
            projetoId > 0);

    const itensExibidos = modoEstatico
        ? execucoes.filter((item) => {
              if (filtroAtivo === "aprovadas") {
                  return item.status === "aprovada";
              }
              if (filtroAtivo === "com_falha") {
                  return item.status === "falhou";
              }
              return true;
          })
        : (dados?.itens ?? []);

    const contadoresEfetivos: ContadoresExecucoesRecentes | null = modoEstatico
        ? {
              todas: execucoes.length,
              aprovadas: execucoes.filter((item) => item.status === "aprovada")
                  .length,
              comFalha: execucoes.filter((item) => item.status === "falhou")
                  .length,
          }
        : contadores;

    const tituloExibido =
        titulo?.trim() || tituloApi || "Execuções Recentes";
    const subtituloExibido = comporSubtituloExibido({
        modoEstatico,
        subtituloApi,
        atualizadoTextoApi,
        subtituloProp: subtitulo,
        projetoNome,
        possuiProjeto,
        carregando,
    });

    const mensagemListaVazia =
        filtroAtivo === "aprovadas"
            ? "Nenhuma execução aprovada encontrada para este projeto."
            : filtroAtivo === "com_falha"
              ? "Nenhuma execução com falha encontrada para este projeto."
              : "Nenhuma execução recente encontrada para este projeto.";

    return (
        <Card
            className={styles.cardContainer}
            data-projeto-id={projetoId ?? undefined}
        >
            <CardHeader className={styles.cabecalho}>
                <div className={styles.titulosWrapper}>
                    <CardTitle className={styles.titulo}>
                        {tituloExibido}
                    </CardTitle>
                    <CardDescription className={styles.subtitulo}>
                        {subtituloExibido}
                    </CardDescription>
                </div>

                <div
                    className={styles.abasFiltro}
                    role="tablist"
                    aria-label="Filtrar execuções de testes"
                >
                    {OPCOES_ABAS.map((aba) => {
                        const ativa = filtroAtivo === aba.valor;
                        const contagem =
                            contadoresEfetivos?.[aba.chaveContador];

                        return (
                            <button
                                key={aba.valor}
                                type="button"
                                role="tab"
                                aria-selected={ativa}
                                className={`${styles.btnAba} ${
                                    ativa ? styles.btnAbaAtiva : ""
                                }`}
                                onClick={() => setFiltroAtivo(aba.valor)}
                            >
                                <span>{aba.rotulo}</span>
                                {typeof contagem === "number" && (
                                    <span className={styles.contadorAba}>
                                        {contagem}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>
            </CardHeader>

            <CardContent className={styles.conteudo}>
                {carregando ? (
                    <div
                        className={styles.estadoPainel}
                        role="status"
                        aria-live="polite"
                    >
                        <Loader2
                            size={26}
                            className={styles.iconeCarregando}
                            aria-hidden="true"
                        />
                        <p className={styles.textoEstado}>
                            Carregando execuções recentes...
                        </p>
                    </div>
                ) : !possuiProjeto ? (
                    <div className={styles.estadoPainel}>
                        <History
                            size={26}
                            className={styles.iconeVazio}
                            aria-hidden="true"
                        />
                        <p className={styles.textoEstado}>
                            Nenhum projeto selecionado.
                        </p>
                        <span className={styles.subtextoEstado}>
                            Selecione um projeto em Ambientes Monitorados para
                            acompanhar as execuções recentes.
                        </span>
                    </div>
                ) : erro ? (
                    <div
                        className={`${styles.estadoPainel} ${styles.estadoPainelErro}`}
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
                ) : itensExibidos.length === 0 ? (
                    <div className={styles.estadoPainel}>
                        <History
                            size={26}
                            className={styles.iconeVazio}
                            aria-hidden="true"
                        />
                        <p className={styles.textoEstado}>
                            {mensagemListaVazia}
                        </p>
                        <span className={styles.subtextoEstado}>
                            Altere o filtro selecionado ou escolha outro projeto
                            em Ambientes Monitorados.
                        </span>
                    </div>
                ) : (
                    <div className={styles.tabelaWrapper}>
                        <div className={styles.gridCabecalho}>
                            <span>Suíte</span>
                            <span>Status</span>
                            <span>Testes</span>
                            <span>Duração</span>
                            <span>Início</span>
                        </div>

                        <ul className={styles.listaExecucoes}>
                            {itensExibidos.map((item, indice) => {
                                const classeIcone =
                                    MAPA_CLASSES_ICONE[item.status] ??
                                    styles.iconeEmExecucao;
                                const classeBadge =
                                    MAPA_CLASSES_BADGE[item.status] ??
                                    styles.badgeEmExecucao;

                                return (
                                    <li
                                        key={`${item.id}-${indice}`}
                                        className={styles.linhaExecucao}
                                    >
                                        {/* 1. Suíte (Ícone + Título e Subtítulo) */}
                                        <div className={styles.celulaSuite}>
                                            <span
                                                className={`${styles.iconeSuiteWrapper} ${classeIcone}`}
                                                aria-hidden="true"
                                            >
                                                {renderIconeStatus(item.status)}
                                            </span>
                                            <div className={styles.infoSuite}>
                                                <h4
                                                    className={styles.nomeSuite}
                                                    title={item.suiteNome}
                                                >
                                                    {item.suiteNome}
                                                </h4>
                                                <span
                                                    className={
                                                        styles.subtituloSuite
                                                    }
                                                    title={item.suiteSubtitulo}
                                                >
                                                    {item.suiteSubtitulo}
                                                </span>
                                            </div>
                                        </div>

                                        {/* 2. Status Badge */}
                                        <div>
                                            <span
                                                className={`${styles.badgeStatus} ${classeBadge}`}
                                            >
                                                {item.statusLabel}
                                            </span>
                                        </div>

                                        {/* 3. Contagem de Testes */}
                                        <div className={styles.celulaTestes}>
                                            {renderCelulaTestes(item)}
                                        </div>

                                        {/* 4. Duração */}
                                        <div className={styles.celulaDuracao}>
                                            {item.duracao}
                                        </div>

                                        {/* 5. Início Relativo */}
                                        <div className={styles.celulaInicio}>
                                            {item.inicioRelativo}
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
