import React, {useMemo} from "react";
import Head from "next/head";
import AppLayout from "@/components/layout/AppLayout";
import VideoSessionPlayer, {
    MARCADORES_SESSAO_PADRAO,
    MarcadorEventoSessao,
} from "@/components/VideoSessionPlayer/VideoSessionPlayer";
import ValidationTable from "@/components/documentoGerado/ValidationTable/ValidationTable";
import {PassoValidacao} from "@/components/documentoGerado/types";
import TestResult from "@/components/testResult/testResult";
import {DadosResultadoTeste, ResultadoPasso} from "@/components/testResult/types";
import styles from "./detalhesTeste.module.css";
import {useRouter} from "next/router";
import {useParams} from "next/navigation";
import useHistorico from "@/hooks/useHistorico";
import useDetalhesTeste from "@/hooks/useDetalhesTeste";
import {apiLocal} from "@/services/api";
import {ExecucaoDetalhe, Passo} from "@/@types/execucaoDetalhe";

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
                                              timestampLabel = "17 de Outubro 2018, 09 : 41 BRT",
                                              runnerInfo = {
                                                  version: "PLAYWRIGHT_RUNNER_v1.42",
                                                  resolution: "1280x720",
                                                  url: "https://app.empresa.com.br/checkout/pagamento-seguro",
                                              },

                                          }: DetalheTesteProps) {
    const sufixoId = testeId ? ` #${testeId.replace(/^#+/, "")}` : "";

    const router = useRouter();
    if (!router.isReady) return null;

    const id = router.query.id;

    const {testes, urlVideo} = useDetalhesTeste(id);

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

    const STATUS_APROVADO = ["PASSOU", "APROVADO", "PASSED", "SUCESSO"];

    const normalizarStatus = (status: string): "PASSOU" | "NAO_PASSOU" =>
        STATUS_APROVADO.includes(status?.toUpperCase()) ? "PASSOU" : "NAO_PASSOU";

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
            screenshot: p.screenshotDepoisUrl
        };
    };

    const execucaoParaResultado = (execucao: ExecucaoDetalhe): DadosResultadoTeste => ({

        passos: execucao.passos.map(adaptarPasso),
    });


    const resultadoTeste = useMemo(
        () => (testes ? execucaoParaResultado(testes) : null),
        [testes]
    );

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
                    timestampLabel={timestampLabel}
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
            </AppLayout>
        </>
    );
}
