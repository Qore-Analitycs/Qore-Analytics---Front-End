import React, { useMemo } from "react";
import Head from "next/head";
import AppLayout from "@/components/layout/AppLayout";
import HistoricoExecucoes from "@/components/HistoricoExecucoes/HistoricoExecucoes";
import ExecucoesRecentes from "@/components/ExecucoesRecentes/ExecucoesRecentes";
import AmbientesMonitorados from "@/components/AmbientesMonitorados/AmbientesMonitorados";
import { useDashboardProjetos } from "@/hooks/useDashboardProjetos";
import styles from "./dashboard.module.css";

export default function DashboardPage() {
    const {
        usuarioAtual,
        projetosVinculados,
        ambientes,
        projetoSelecionadoId,
        selecionarProjeto,
        selecionarTodosProjetos,
        carregando: carregandoAmbientes,
        erro: erroAmbientes,
        recarregar: recarregarAmbientes,
    } = useDashboardProjetos();

    const projetosEscopo = useMemo(
        () =>
            projetosVinculados.map((projeto) => ({
                id: projeto.id,
                nome: projeto.nome,
                empresaId: projeto.empresaId,
            })),
        [projetosVinculados]
    );

    const projetoSelecionado =
        projetosVinculados.find(
            (projeto) => projeto.id === projetoSelecionadoId
        ) ?? null;

    const usuarioAtualId =
        (
            usuarioAtual?.id ??
            usuarioAtual?.Id ??
            usuarioAtual?.usuarioId ??
            usuarioAtual?.UsuarioId
        )?.trim() || undefined;

    return (
        <>
            <Head>
                <title>Painel de Monitoramento | Qore Analytics</title>
            </Head>

            <AppLayout maxWidth="1520px">
                {/* 1. Cabeçalho da Página */}
                <header className={styles.cabecalhoPagina}>
                    <h1 className={styles.tituloPrincipal}>
                        Painel de Monitoramento
                    </h1>
                </header>

                {/* 2. Grid Principal de Monitoramento (Linha 1: 2fr + 1fr | Linha 2: 100%) */}
                <section
                    className={styles.gridMonitoramento}
                    aria-label="Monitoramento em Tempo Real"
                >
                    <div className={styles.celulaHistorico}>
                        <HistoricoExecucoes
                            projetoId={projetoSelecionadoId}
                            projetosEscopo={projetosEscopo}
                            projetoNome={projetoSelecionado?.nome}
                            empresaId={projetoSelecionado?.empresaId}
                            aguardandoProjeto={carregandoAmbientes}
                        />
                    </div>

                    <div className={styles.celulaAmbientes}>
                        <AmbientesMonitorados
                            ambientes={ambientes}
                            projetoSelecionadoId={projetoSelecionadoId}
                            onSelecionarProjeto={selecionarProjeto}
                            onSelecionarTodos={selecionarTodosProjetos}
                            carregando={carregandoAmbientes}
                            erro={erroAmbientes}
                            onTentarNovamente={recarregarAmbientes}
                        />
                    </div>

                    <div className={styles.celulaExecucoesRecentes}>
                        <ExecucoesRecentes
                            projetoId={projetoSelecionadoId}
                            projetosEscopo={projetosEscopo}
                            projetoNome={projetoSelecionado?.nome}
                            usuarioId={usuarioAtualId}
                            aguardandoProjeto={carregandoAmbientes}
                        />
                    </div>
                </section>
            </AppLayout>
        </>
    );
}
