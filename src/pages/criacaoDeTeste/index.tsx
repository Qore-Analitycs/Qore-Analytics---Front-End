import { useMemo, useState } from "react";
import Head from "next/head";
import { ShieldCheck } from "lucide-react";
import AppLayout from "@/components/layout/AppLayout";
import PromptCenario, {
    DadosPromptCenario,
} from "@/components/promptCenario/promptCenario";
import DocumentoGerado from "@/components/documentoGerado/documentoGerado";
import {
    DadosRoteiro,
    ItemCondicao,
    PassoValidacao,
    ResumoRoteiro,
} from "@/components/documentoGerado/types";
import TestResult from "@/components/testResult/testResult";
import PlaywrightLiveMonitor from "@/components/PlaywrightLiveMonitor/PlaywrightLiveMonitor";
import { usePrompt } from "@/hooks/useGeracaoPrompt";
import {
    ehUrlGitHubOuHttpValida,
    ehUrlHttpValida,
    MENSAGEM_ERRO_URL_OBRIGATORIA,
    usePlaywrightExecucao,
} from "@/hooks/usePlaywrightExecucao";
import type { GerarPlanoTesteDto } from "@/@types/geracaoPrompt";
import { toastErro } from "@/utils/toast";
import styles from "./criacaoTeste.module.css";

interface DocumentoGeradoMapeado {
    titulo: string;
    commit: string;
    autor: string;
    data: string;
    resumo: ResumoRoteiro;
    preCondicoes: ItemCondicao[];
    criteriosAceitacao: ItemCondicao[];
    passos: PassoValidacao[];
}

const mapearPlanoParaDocumento = (
    plano: GerarPlanoTesteDto
): DocumentoGeradoMapeado => {
    return {
        titulo: plano.titulo?.trim() || "Roteiro de Teste E2E",
        commit: plano.commit?.trim() || "N/A",
        autor: plano.nome?.trim() || "Qore Analytics IA",
        data: plano.data?.trim() || new Date().toLocaleDateString("pt-BR"),
        resumo: {
            focoTeste: plano.focoTeste?.trim() || "Caminho Feliz",
            ...(plano.impacto?.trim() ? { impacto: plano.impacto.trim() } : {}),
        },
        preCondicoes: (plano.preCondicoes ?? []).map((texto, idx) => ({
            id: `pre-${idx + 1}`,
            texto,
        })),
        criteriosAceitacao: (plano.criteriosMinimosAceitacao ?? []).map(
            (texto, idx) => ({
                id: `crit-${idx + 1}`,
                texto,
            })
        ),
        passos: (plano.passos ?? []).map((passo, idx) => ({
            id: `passo-${passo.id || idx + 1}`,
            acao: passo.descricao?.trim() || passo.titulo?.trim() || `Passo ${idx + 1}`,
            dadoEntrada:
                passo.dadosTeste?.trim() ||
                (passo.alvo?.trim() ? `Alvo: ${passo.alvo.trim()}` : ""),
            resultadoEsperado: passo.resultadoEsperado?.trim() || "",
            focoDiff: Boolean(passo.criterioMinimo),
        })),
    };
};

export default function CriacaoTestePage() {
    const [erroUrl, setErroUrl] = useState<string | undefined>(undefined);
    const [erroUrlAlvo, setErroUrlAlvo] = useState<string | undefined>(undefined);
    const [erroProjeto, setErroProjeto] = useState<string | undefined>(undefined);
    const [erroDescricao, setErroDescricao] = useState<string | undefined>(
        undefined
    );

    const [dadosPrompt, setDadosPrompt] = useState<DadosPromptCenario>({
        projetoId: 0,
        urlPullRequest: "",
        urlAlvo: "",
        branch: "",
        commit: "",
        descricaoFluxo: "",
    });

    const [versaoDocumento, setVersaoDocumento] = useState(0);

    const {
        planoAtual,
        carregando: gerandoRoteiro,
        inspecaoGitHub,
        inspecionarGitHub,
        limparInspecaoGitHub,
        gerarPrompt,
    } = usePrompt();

    const {
        execucaoId,
        execucaoIniciada,
        relatorio,
        frameAoVivoUrl,
        executando,
        erroExecucao,
        avaliacaoDod,
        resultadoTeste,
        iniciarExecucao,
        registrarAssinatura,
        resetarExecucao,
    } = usePlaywrightExecucao();

    const documentoGerado = useMemo(
        () => (planoAtual ? mapearPlanoParaDocumento(planoAtual) : null),
        [planoAtual]
    );

    const handleDadosPromptChange = (novosDados: DadosPromptCenario) => {
        setDadosPrompt(novosDados);

        const urlPullRequestLimpa = novosDados.urlPullRequest.trim();
        const urlAlvoLimpa = novosDados.urlAlvo.trim();

        if (urlAlvoLimpa && erroUrlAlvo) {
            setErroUrlAlvo(undefined);
        }
        if (urlPullRequestLimpa && erroUrl) {
            setErroUrl(undefined);
        }

        if (urlPullRequestLimpa && !urlAlvoLimpa && erroUrlAlvo === MENSAGEM_ERRO_URL_OBRIGATORIA) {
            setErroUrlAlvo(undefined);
        }
        if (urlAlvoLimpa && !urlPullRequestLimpa && erroUrl === MENSAGEM_ERRO_URL_OBRIGATORIA) {
            setErroUrl(undefined);
        }

        if (novosDados.projetoId > 0 && erroProjeto) {
            setErroProjeto(undefined);
        }
        if (novosDados.descricaoFluxo.trim() && erroDescricao) {
            setErroDescricao(undefined);
        }
    };

    const validarUrlsObrigatorias = (
        urlPullRequestBruta: string,
        urlAlvoBruta: string
    ): string | null => {
        const urlPullRequestLimpa = urlPullRequestBruta.trim();
        const urlAlvoLimpa = urlAlvoBruta.trim();

        if (!urlPullRequestLimpa && !urlAlvoLimpa) {
            setErroUrl(MENSAGEM_ERRO_URL_OBRIGATORIA);
            setErroUrlAlvo(MENSAGEM_ERRO_URL_OBRIGATORIA);
            return MENSAGEM_ERRO_URL_OBRIGATORIA;
        }

        let primeiraMensagemErro: string | null = null;

        if (
            urlPullRequestLimpa &&
            !ehUrlGitHubOuHttpValida(urlPullRequestLimpa)
        ) {
            const msgPr =
                "Informe uma URL válida do GitHub ou iniciando com http:// ou https://.";
            setErroUrl(msgPr);
            primeiraMensagemErro = msgPr;
        } else {
            setErroUrl(undefined);
        }

        if (urlAlvoLimpa && !ehUrlHttpValida(urlAlvoLimpa)) {
            const msgAlvo =
                "Informe uma URL válida iniciando com http:// ou https://.";
            setErroUrlAlvo(msgAlvo);
            primeiraMensagemErro = primeiraMensagemErro ?? msgAlvo;
        } else {
            setErroUrlAlvo(undefined);
        }

        return primeiraMensagemErro;
    };

    const handleGerarRoteiro = async (dados: DadosPromptCenario) => {
        setDadosPrompt(dados);

        const erroValidacaoUrl = validarUrlsObrigatorias(
            dados.urlPullRequest,
            dados.urlAlvo
        );
        const faltaProjeto = !(dados.projetoId > 0);

        if (faltaProjeto) {
            setErroProjeto("Selecione um projeto para criar o teste.");
        } else {
            setErroProjeto(undefined);
        }

        if (erroValidacaoUrl || faltaProjeto) {
            return;
        }

        setErroDescricao(undefined);

        const plano = await gerarPrompt({
            projetoId: dados.projetoId,
            urlPullRequest: dados.urlPullRequest || null,
            branch: dados.branch || null,
            commitSha: dados.commit || null,
            urlAlvo: dados.urlAlvo || null,
            prompt: dados.descricaoFluxo,
        });

        if (!plano) {
            return;
        }

        resetarExecucao();
        if (!dados.urlAlvo.trim() && plano.urlAlvo?.trim()) {
            setDadosPrompt((prev) => ({
                ...prev,
                urlAlvo: plano.urlAlvo.trim(),
            }));
        }
        setVersaoDocumento((prev) => prev + 1);
    };

    const handleExecutarTesteIA = async (
        passos: PassoValidacao[],
        dadosRoteiro?: DadosRoteiro
    ) => {
        const urlAlvo = (
            dadosPrompt.urlAlvo ||
            planoAtual?.urlAlvo ||
            ""
        ).trim();
        const urlPullRequest = dadosPrompt.urlPullRequest.trim();

        const erroValidacao = validarUrlsObrigatorias(urlPullRequest, urlAlvo);
        const projetoIdEfetivo =
            dadosPrompt.projetoId || planoAtual?.projetoId || 0;

        if (!(projetoIdEfetivo > 0)) {
            const msgProjeto = "Selecione um projeto antes de executar o teste.";
            setErroProjeto(msgProjeto);
            toastErro(erroValidacao ?? msgProjeto);
            return;
        }

        setErroProjeto(undefined);

        if (erroValidacao) {
            toastErro(erroValidacao);
            return;
        }

        await iniciarExecucao({
            urlAlvo,
            urlPullRequest,
            projetoId: projetoIdEfetivo,
            titulo:
                dadosRoteiro?.titulo ||
                documentoGerado?.titulo ||
                "Execução E2E Automatizada",
            commit: dadosPrompt.commit || dadosRoteiro?.commit,
            autor: dadosRoteiro?.autor,
            data: dadosRoteiro?.data,
            resumo: dadosRoteiro?.resumo,
            preCondicoes: dadosRoteiro?.preCondicoes.map((item) => item.texto),
            criteriosMinimosAceitacao: dadosRoteiro?.criteriosAceitacao.map(
                (item) => item.texto
            ),
            passos,
        });
    };

    return (
        <>
            <Head>
                <title>Criação de Teste E2E | Qore Analytics</title>
            </Head>

            <AppLayout maxWidth="1520px" containerClassName={styles.conteudoLimitado}>
                {/* Topo da Página */}
                <header className={styles.topoPagina}>
                    <h1 className={styles.tituloSecaoPrincipal}>
                        Criação de Teste E2E
                    </h1>
                </header>

                {/* Bloco 1: Prompt de Geração de Cenários */}
                <section
                    className={styles.blocoSecao}
                    aria-label="Prompt de Geração de Cenários"
                >
                    <PromptCenario
                        carregando={gerandoRoteiro}
                        erroUrl={erroUrl}
                        erroUrlAlvo={erroUrlAlvo}
                        erroProjeto={erroProjeto}
                        erroDescricao={erroDescricao}
                        inspecaoGitHub={inspecaoGitHub}
                        onInspecionarGitHub={inspecionarGitHub}
                        onLimparInspecaoGitHub={limparInspecaoGitHub}
                        onDadosChange={handleDadosPromptChange}
                        onGerarRoteiro={handleGerarRoteiro}
                    />
                </section>

                {/* Bloco 2: Documento Gerado (exibido somente após geração via POST /PassosTeste/gerar) */}
                {documentoGerado && (
                    <section
                        className={styles.blocoSecao}
                        aria-label="Documento gerado"
                    >
                        <DocumentoGerado
                            key={versaoDocumento}
                            tituloInicial={documentoGerado.titulo}
                            commitInicial={documentoGerado.commit}
                            autorInicial={documentoGerado.autor}
                            dataInicial={documentoGerado.data}
                            resumoInicial={documentoGerado.resumo}
                            preCondicoesIniciais={documentoGerado.preCondicoes}
                            criteriosIniciais={documentoGerado.criteriosAceitacao}
                            passosIniciais={documentoGerado.passos}
                            carregandoIA={executando}
                            onExecutarTesteIA={handleExecutarTesteIA}
                        />
                    </section>
                )}

                {/* Banner de Confirmação de Assinatura DoD */}
                {avaliacaoDod && (
                    <section
                        className={`${styles.bannerAssinatura} ${/reprov/i.test(avaliacaoDod.decisao)
                            ? styles.bannerReprovado
                            : styles.bannerAprovado
                            }`}
                        aria-label="Status de homologação digital DoD"
                    >
                        <div className={styles.bannerAssinaturaEsquerda}>
                            <ShieldCheck size={20} aria-hidden="true" />
                            <div>
                                <p className={styles.bannerTitulo}>
                                    Documento Homologado ({avaliacaoDod.decisao})
                                </p>
                                <p className={styles.bannerDetalhes}>
                                    {avaliacaoDod.avaliadoPor?.assinandoComoTexto ||
                                        avaliacaoDod.avaliadoPor?.nome ||
                                        "Avaliador QA"}{" "}
                                    • {avaliacaoDod.assinadoEmFormatado} • Hash:{" "}
                                    <code>{avaliacaoDod.hashAssinatura.slice(0, 16)}...</code>
                                </p>
                            </div>
                        </div>

                        {avaliacaoDod.assinaturaBase64 && (
                            <img
                                src={avaliacaoDod.assinaturaBase64}
                                alt="Assinatura digital registrada"
                                className={styles.bannerImagemAssinatura}
                            />
                        )}
                    </section>
                )}

                {/* Bloco 3: Monitoramento ao Vivo Playwright (/live + polling) */}
                <PlaywrightLiveMonitor
                    execucaoId={execucaoId}
                    execucaoIniciada={execucaoIniciada}
                    relatorio={relatorio}
                    frameAoVivoUrl={frameAoVivoUrl}
                    executando={executando}
                    erroExecucao={erroExecucao}
                />

                {/* Bloco 4: Resultado Final do Teste */}
                {resultadoTeste && (
                    <section
                        className={styles.blocoSecao}
                        aria-label="Resultado do teste"
                    >
                        <TestResult
                            resultado={resultadoTeste}
                            execucaoId={execucaoId}
                            tituloDocumento={relatorio?.titulo || documentoGerado?.titulo}
                            onAssinado={registrarAssinatura}
                        />
                    </section>
                )}
            </AppLayout>
        </>
    );
}
