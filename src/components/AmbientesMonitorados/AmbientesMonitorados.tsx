import React from "react";
import { AlertCircle, FolderGit2, Loader2, RefreshCw, Server } from "lucide-react";
import styles from "./AmbientesMonitorados.module.css";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";

export type VarianteStatusAmbiente = "saudavel" | "alerta" | "operacional";

export type AmbienteMonitorado = {
    id: string;
    projetoId?: number;
    titulo: string;
    subtitulo: string;
    statusTexto: string;
    exibirPonto?: boolean;
    detalheSecundario: string;
    variante: VarianteStatusAmbiente;
};

export type AmbientesMonitoradosProps = {
    ambientes?: AmbienteMonitorado[];
    limite?: number;
    projetoSelecionadoId?: number | null;
    onSelecionarProjeto?: (projetoId: number) => void;
    onSelecionarTodos?: () => void;
    carregando?: boolean;
    erro?: string | null;
    onTentarNovamente?: () => void;
};

const AMBIENTES_PADRAO: AmbienteMonitorado[] = [
    {
        id: "prod-us-east-1",
        titulo: "Cluster Produção - us-east-1",
        subtitulo: "240 endpoints ativos",
        statusTexto: "100% Saudável",
        exibirPonto: true,
        detalheSecundario: "latência: 112ms",
        variante: "saudavel",
    },
    {
        id: "staging-sa-east-1",
        titulo: "Staging / Homologação - sa-east-1",
        subtitulo: "184 endpoints ativos",
        statusTexto: "98.8% Saudável",
        exibirPonto: false,
        detalheSecundario: "1 alerta menor",
        variante: "alerta",
    },
    {
        id: "sandbox-dev",
        titulo: "Sandbox Desenvolvedores",
        subtitulo: "96 mocks & stubs ativos",
        statusTexto: "Operacional",
        exibirPonto: true,
        detalheSecundario: "latência: 45ms",
        variante: "operacional",
    },
    {
        id: "api-gateway",
        titulo: "API Gateway / Edge - global",
        subtitulo: "32 rotas autenticadas",
        statusTexto: "100% Saudável",
        exibirPonto: true,
        detalheSecundario: "latência: 28ms",
        variante: "saudavel",
    },
    {
        id: "qa-regression",
        titulo: "Cluster Regressão E2E - us-west-2",
        subtitulo: "112 workers paralelos",
        statusTexto: "Operacional",
        exibirPonto: true,
        detalheSecundario: "latência: 84ms",
        variante: "operacional",
    },
];

const MAPA_CLASSES_BADGE: Record<VarianteStatusAmbiente, string> = {
    saudavel: styles.badgeSaudavel,
    alerta: styles.badgeAlerta,
    operacional: styles.badgeOperacional,
};

export default function AmbientesMonitorados({
    ambientes = AMBIENTES_PADRAO,
    limite,
    projetoSelecionadoId = null,
    onSelecionarProjeto,
    onSelecionarTodos,
    carregando = false,
    erro = null,
    onTentarNovamente,
}: AmbientesMonitoradosProps) {
    const listaExibida =
        typeof limite === "number" && limite > 0
            ? ambientes.slice(0, limite)
            : ambientes;

    const exibindoTodos = projetoSelecionadoId === null;
    const exibirBotaoTodos =
        !carregando &&
        !erro &&
        listaExibida.length > 0 &&
        Boolean(onSelecionarTodos);

    const renderConteudoItem = (item: AmbienteMonitorado) => (
        <>
            <div className={styles.infoEsquerda}>
                <h3 className={styles.tituloAmbiente} title={item.titulo}>
                    {item.titulo}
                </h3>
                <span
                    className={styles.subtituloAmbiente}
                    title={item.subtitulo}
                >
                    {item.subtitulo}
                </span>
            </div>

            <div className={styles.infoDireita}>
                <span
                    className={`${styles.badgeStatus} ${MAPA_CLASSES_BADGE[item.variante]
                        }`}
                >
                    {item.exibirPonto && (
                        <span
                            className={styles.pontoStatus}
                            aria-hidden="true"
                        >
                            ●
                        </span>
                    )}
                    {item.statusTexto}
                </span>
                <span
                    className={styles.detalheStatus}
                    title={item.detalheSecundario}
                >
                    {item.detalheSecundario}
                </span>
            </div>
        </>
    );

    return (
        <Card className={styles.cardContainer}>
            <CardHeader className={styles.cabecalho}>
                <CardTitle className={styles.titulo}>
                    Ambientes Monitorados
                </CardTitle>

                <div className={styles.acoesTopo}>
                    {exibirBotaoTodos && (
                        <button
                            type="button"
                            className={`${styles.btnTodosProjetos} ${
                                exibindoTodos ? styles.btnTodosProjetosAtivo : ""
                            }`}
                            aria-pressed={exibindoTodos}
                            onClick={onSelecionarTodos}
                            title="Exibir métricas de todos os projetos vinculados"
                        >
                            <span>Todos</span>
                            <span className={styles.contadorTodos}>
                                {listaExibida.length}
                            </span>
                        </button>
                    )}

                    <span
                        className={styles.iconeTopoWrapper}
                        aria-hidden="true"
                        title="Projetos monitorados vinculados ao usuário"
                    >
                        <Server size={17} />
                    </span>
                </div>
            </CardHeader>

            <CardContent className={styles.conteudo}>
                {carregando ? (
                    <div
                        className={styles.estadoLista}
                        role="status"
                        aria-live="polite"
                    >
                        <Loader2
                            size={24}
                            className={styles.iconeCarregando}
                            aria-hidden="true"
                        />
                        <p className={styles.textoEstado}>
                            Carregando projetos vinculados...
                        </p>
                    </div>
                ) : erro ? (
                    <div
                        className={`${styles.estadoLista} ${styles.estadoListaErro}`}
                        role="alert"
                    >
                        <AlertCircle
                            size={24}
                            className={styles.iconeErro}
                            aria-hidden="true"
                        />
                        <p className={styles.textoEstado}>{erro}</p>
                        {onTentarNovamente && (
                            <button
                                type="button"
                                className={styles.btnTentarNovamente}
                                onClick={onTentarNovamente}
                            >
                                <RefreshCw size={14} aria-hidden="true" />
                                Tentar novamente
                            </button>
                        )}
                    </div>
                ) : listaExibida.length === 0 ? (
                    <div className={styles.estadoLista}>
                        <FolderGit2
                            size={24}
                            className={styles.iconeVazio}
                            aria-hidden="true"
                        />
                        <p className={styles.textoEstado}>
                            Nenhum projeto vinculado ao usuário atual.
                        </p>
                        <span className={styles.subtextoEstado}>
                            Os projetos em que você estiver vinculado aparecerão
                            aqui para seleção.
                        </span>
                    </div>
                ) : (
                    <ul className={styles.listaAmbientes}>
                        {listaExibida.map((item) => {
                            const idNumerico = item.projetoId;
                            const selecionavel =
                                typeof idNumerico === "number" &&
                                idNumerico > 0 &&
                                Boolean(onSelecionarProjeto);
                            const estaSelecionado =
                                typeof idNumerico === "number" &&
                                projetoSelecionadoId !== null &&
                                idNumerico === projetoSelecionadoId;

                            return (
                                <li
                                    key={item.id}
                                    className={styles.itemAmbiente}
                                >
                                    {selecionavel ? (
                                        <button
                                            type="button"
                                            className={`${styles.subCardAmbiente} ${styles.subCardAmbienteClicavel} ${estaSelecionado
                                                    ? styles.subCardAmbienteAtivo
                                                    : ""
                                                }`}
                                            aria-pressed={estaSelecionado}
                                            onClick={() =>
                                                onSelecionarProjeto?.(
                                                    idNumerico
                                                )
                                            }
                                        >
                                            {renderConteudoItem(item)}
                                        </button>
                                    ) : (
                                        <div
                                            className={`${styles.subCardAmbiente} ${estaSelecionado
                                                    ? styles.subCardAmbienteAtivo
                                                    : ""
                                                }`}
                                        >
                                            {renderConteudoItem(item)}
                                        </div>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                )}
            </CardContent>
        </Card>
    );
}
