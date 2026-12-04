import React, { useMemo, useState } from "react";
import Head from "next/head";
import { ShieldCheck } from "lucide-react";
import AppLayout from "@/components/layout/AppLayout";
import Botao from "@/components/botao/botao";
import VideoSessionPlayer, {
    MARCADORES_SESSAO_PADRAO,
    MarcadorEventoSessao,
} from "@/components/VideoSessionPlayer/VideoSessionPlayer";
import ValidationTable from "@/components/documentoGerado/ValidationTable/ValidationTable";
import { PassoValidacao } from "@/components/documentoGerado/types";
import TestResult from "@/components/testResult/testResult";
import { DadosResultadoTeste, ResultadoPasso } from "@/components/testResult/types";
import ModalAssinatura from "@/components/modalAssinatura/ModalAssinatura";
import styles from "./detalhesTeste.module.css";
import { useRouter } from "next/router";
import useDetalhesTeste from "@/hooks/useDetalhesTeste";
import type { Passo } from "@/@types/execucaoDetalhe";
import type { AvaliacaoDodDto } from "@/@types/playwright";

const STATUS_APROVADO = ["PASSOU", "APROVADO", "PASSED", "SUCESSO"];

const normalizarStatus = (status: string): "PASSOU" | "NAO_PASSOU" =>
    STATUS_APROVADO.includes(status?.toUpperCase()) ? "PASSOU" : "NAO_PASSOU";

const formatarDataExecucao = (dataIso?: string | null): string => {
    if (!dataIso?.trim()) return "—";
    const data = new Date(dataIso.trim());
    if (Number.isNaN(data.getTime())) return "—";

    const partes = new Intl.DateTimeFormat("pt-BR", {
        day: "2-digit",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    }).formatToParts(data);

    const obter = (tipo: Intl.DateTimeFormatPartTypes) =>
        partes.find((parte) => parte.type === tipo)?.value ?? "";

    const dia = obter("day");
    const mesBruto = obter("month");
    const mes = mesBruto
        ? mesBruto.charAt(0).toUpperCase() + mesBruto.slice(1)
        : "";
    const ano = obter("year");
    const hora = obter("hour");
    const minuto = obter("minute");

    return `${dia} de ${mes} ${ano}, ${hora}:${minuto}`;
};

const formatarDuracao = (ms: number): string => {
    if (ms < 1000) return `${ms}ms`;
    const s = ms / 1000;
    if (s < 60) return `${s.toFixed(1)}s`;
    const min = Math.floor(s / 60);
    return `${min}min ${Math.round(s % 60)}s`;
};

const adaptarPasso = (p: Passo, index: number): ResultadoPasso => {
    const status = normalizarStatus(p.status);

    return {
        id: String(p.id),
        numero: index + 1,
        titulo: p.titulo,
        descricao: p.descricao || undefined,
        status,
        tempoExecucaoMs: p.duracaoMs,
        tempoExecucaoLabel: formatarDuracao(p.duracaoMs),
        erroDetalhe:
            status === "NAO_PASSOU" ? p.erro ?? p.diagnostico : undefined,
        tags: [
            ...(p.tipo ? [p.tipo] : []),
            ...(p.criterioMinimo ? ["Critério mínimo"] : []),
        ],
        screenshot: p.screenshotDepoisUrl,
    };
};

export interface DetalheTesteProps {
    /** Identificador do teste selecionado na listagem de histórico */
    testeId?: string;
    /** Título opcional do caso de teste */
    tituloTeste?: string;
    /** URL do vídeo da sessão E2E (.mp4 / .webm). Se ausente ou indisponível, o player exibe "Vídeo não encontrado". */
    videoSrc?: string;
    /** Lista de eventos/marcadores da linha do tempo */
    events?: MarcadorEventoSessao[];
    /** Título exibido no cabeçalho do player de vídeo */
    sessionTitle?: string;
    /** Badge técnico de resolução/FPS */
    resolutionBadge?: string;
    /** Data/hora formatada da sessão gravada */
    timestampLabel?: string;
    /** Metadados do runner Playwright exibidos na barra do navegador */
    runnerInfo?: {
        version?: string;
        resolution?: string;
        url?: string;
    };
    /** Passos do Roteiro Detalhado de Validação Manual */
    passosRoteiro?: PassoValidacao[];
    /** Dados de resultado dos passos executados */

}

export default function DetalhesTestePage({
    testeId,
    tituloTeste,
    events = MARCADORES_SESSAO_PADRAO,
    sessionTitle = "Gravação Contínua da Sessão Web",
    timestampLabel,
    runnerInfo = {
        version: "PLAYWRIGHT_RUNNER_v1.42",
        resolution: "1280x720",
        url: "https://app.empresa.com.br/checkout/pagamento-seguro",
    },

}: DetalheTesteProps) {
    const sufixoId = testeId ? ` #${testeId.replace(/^#+/, "")}` : "";

    const router = useRouter();
    const rawId = router.query.id;
    const id = Array.isArray(rawId) ? rawId[0] ?? "" : rawId ?? "";

    const { testes, setTestes, urlVideo } = useDetalhesTeste(router.isReady ? id : "");
    const [modalAssinarAberto, setModalAssinarAberto] = useState(false);

    const execucaoIdNumerico = useMemo(() => {
        if (testes?.execucaoId) return testes.execucaoId;
        const parsed = Number(id.replace(/^#+/, "").trim());
        return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
    }, [id, testes?.execucaoId]);

    const avaliacaoDod = testes?.avaliacaoDod ?? null;
    const estaAssinado = Boolean(
        avaliacaoDod ||
        /^(aprovado_por_qa|reprovado_por_qa)$/i.test(
            (testes?.statusDod ?? "").trim()
        )
    );

    const handleAssinado = (avaliacao: AvaliacaoDodDto) => {
        setTestes((prev) =>
            prev
                ? {
                    ...prev,
                    avaliacaoDod: avaliacao,
                    statusDod: avaliacao.decisao,
                }
                : prev
        );
    };

    const passosValidacao = (testes?.passos ?? []).map((passo) => ({
        id: String(passo.id),
        acao: passo.descricao || passo.titulo,
        dadoEntrada:
            typeof passo.dadosTeste === "string"
                ? passo.dadosTeste
                : passo.dadosTeste
                    ? JSON.stringify(passo.dadosTeste, null, 2)
                    : "",
        resultadoEsperado: passo.resultadoEsperado ?? "",
        focoDiff: false,
    }));

    const resultadoTeste = useMemo<DadosResultadoTeste | null>(
        () =>
            testes
                ? {
                    passos: testes.passos.map(adaptarPasso),
                }
                : null,
        [testes]
    );

    const dataSessaoFormatada = useMemo(() => {
        if (timestampLabel) return timestampLabel;
        if (!testes) return "Carregando data...";
        return formatarDataExecucao(testes.iniciadoEm || testes.finalizadoEm);
    }, [testes, timestampLabel]);

    if (!router.isReady) return null;

    const componenteResultad = !resultadoTeste ? <>
        <p>Os testes estão sendo carregados</p>
    </> : <TestResult
        resultado={resultadoTeste}
        readOnly
        mode="view"
    />


    return (
        <>
            <Head>
                <title>{`Detalhes do Teste${sufixoId} | Qore Analytics`}</title>
            </Head>

            <AppLayout maxWidth="1520px" containerClassName={styles.container}>
                {/* 1. Cabeçalho da Página */}
                <header className={styles.cabecalhoPagina}>
                    <div className={styles.textosCabecalho}>
                        {testeId && (
                            <span className={styles.categoriaPagina}>
                                Execução #{testeId.replace(/^#+/, "")}
                                {tituloTeste ? ` • ${tituloTeste}` : ""}
                            </span>
                        )}
                        <h1 className={styles.tituloRelatorio}>
                            Detalhes do Teste
                        </h1>
                    </div>
                </header>

                {/* 2. Player de Sessão de Vídeo e Telemetria */}
                {urlVideo && <VideoSessionPlayer
                    src={`${urlVideo}`}
                    events={events}
                    sessionTitle={sessionTitle}
                    timestampLabel={dataSessaoFormatada}
                    runnerInfo={runnerInfo}
                />
                }
                {/* 3. Roteiro Detalhado de Validação Manual (Modo Leitura) */}
                <ValidationTable
                    passos={passosValidacao}
                    readOnly
                    mode="view"
                />

                {/* 4. Resultado do Teste (Modo Leitura com indicador Taxa de Aderência) */}
                {componenteResultad}

                {/* 5. Assinatura DoD ou Botão Assinar Teste no final da página */}
                {testes && (
                    estaAssinado ? (
                        <section
                            className={`${styles.bannerAssinatura} ${avaliacaoDod?.decisao === "REPROVADO_POR_QA"
                                ? styles.bannerReprovado
                                : styles.bannerAprovado
                                }`}
                            aria-label="Assinatura digital DoD"
                        >
                            <div className={styles.bannerAssinaturaEsquerda}>
                                <ShieldCheck size={22} aria-hidden="true" />
                                <div>
                                    <p className={styles.bannerTitulo}>
                                        Documento Assinado ({avaliacaoDod?.decisao || testes.statusDod})
                                    </p>
                                    {avaliacaoDod && (
                                        <>
                                            <p className={styles.bannerDetalhes}>
                                                {avaliacaoDod.avaliadoPor?.assinandoComoTexto ||
                                                    avaliacaoDod.avaliadoPor?.nome ||
                                                    "Avaliador QA"}{" "}
                                                • {avaliacaoDod.assinadoEmFormatado} • Hash:{" "}
                                                <code>{avaliacaoDod.hashAssinatura.slice(0, 16)}...</code>
                                            </p>
                                            {avaliacaoDod.justificativaTecnica && (
                                                <p className={styles.bannerJustificativa}>
                                                    {avaliacaoDod.justificativaTecnica}
                                                </p>
                                            )}
                                        </>
                                    )}
                                </div>
                            </div>

                            {avaliacaoDod?.assinaturaBase64 && (
                                <img
                                    src={avaliacaoDod.assinaturaBase64}
                                    alt="Assinatura digital registrada"
                                    className={styles.bannerImagemAssinatura}
                                />
                            )}
                        </section>
                    ) : (
                        <section
                            className={styles.secaoAssinarFinal}
                            aria-label="Assinar documento do teste"
                        >
                            <div className={styles.secaoAssinarTextos}>
                                <h2 className={styles.secaoAssinarTitulo}>
                                    Homologação Digital (DoD) Pendente
                                </h2>
                                <p className={styles.secaoAssinarDescricao}>
                                    Este documento ainda não foi assinado. Revise as evidências acima e registre sua assinatura como QA ou ADMIN.
                                </p>
                            </div>

                            <div className={styles.secaoAssinarBotao}>
                                <Botao
                                    type="button"
                                    texto="Assinar Teste"
                                    variante="laranja"
                                    tamanho="compacto"
                                    onPress={() => setModalAssinarAberto(true)}
                                />
                            </div>
                        </section>
                    )
                )}
            </AppLayout>

            <ModalAssinatura
                isOpen={modalAssinarAberto}
                onClose={() => setModalAssinarAberto(false)}
                execucaoId={execucaoIdNumerico}
                tituloDocumento={testes?.titulo || tituloTeste}
                redirecionarParaHistorico={false}
                onAssinado={handleAssinado}
            />
        </>
    );
}
