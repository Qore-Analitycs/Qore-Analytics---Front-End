import React, { useState } from "react";
import { AlertCircle, CheckCircle2, Clock, ImageIcon, XCircle } from "lucide-react";
import { resolverUrlEvidencia } from "@/services/api";
import {
    EvidenciaImagemPasso,
    FiltroResultado,
    ROTULOS_EVIDENCIA_PASSO,
    ResultadoPasso,
    TipoEvidenciaPasso,
} from "../types";
import styles from "./ResultStepList.module.css";

export type ResultStepListProps = {
    passos: ResultadoPasso[];
    filtroAtivo: FiltroResultado;
};

type EntradaEvidenciaBruta = Readonly<{
    tipo: TipoEvidenciaPasso;
    url: string | undefined;
}>;

/**
 * Monta e deduplica a lista tipada de evidências de um passo já resolvidas para a origem da API.
 */
const obterImagensPasso = (passo: ResultadoPasso): EvidenciaImagemPasso[] => {
    const candidatas: EntradaEvidenciaBruta[] = [
        { tipo: "antes", url: resolverUrlEvidencia(passo.screenshotAntes) },
        { tipo: "depois", url: resolverUrlEvidencia(passo.screenshotDepois) },
    ];

    const possuiAntesOuDepois = candidatas.some((item) => Boolean(item.url));
    if (!possuiAntesOuDepois) {
        candidatas.push({
            tipo: "unica",
            url: resolverUrlEvidencia(passo.screenshot),
        });
    }

    const urlsVistas = new Set<string>();
    const resultado: EvidenciaImagemPasso[] = [];

    for (const item of candidatas) {
        if (!item.url || urlsVistas.has(item.url)) continue;
        urlsVistas.add(item.url);
        resultado.push({
            tipo: item.tipo,
            label: ROTULOS_EVIDENCIA_PASSO[item.tipo],
            url: item.url,
        });
    }

    return resultado;
};

const ResultStepList = ({ passos, filtroAtivo }: ResultStepListProps) => {
    const [imagensComFalha, setImagensComFalha] = useState<Record<string, boolean>>({});

    const passosFiltrados = passos.filter((passo) => {
        if (filtroAtivo === "TODOS") return true;
        return passo.status === filtroAtivo;
    });

    if (passosFiltrados.length === 0) {
        return (
            <div className={styles.estadoVazio}>
                Nenhum passo encontrado para o filtro selecionado.
            </div>
        );
    }

    return (
        <ul className={styles.lista}>
            {passosFiltrados.map((passo) => {
                const passou = passo.status === "PASSOU";
                const numeroFormatado = String(passo.numero).padStart(2, "0");
                const imagens = obterImagensPasso(passo);
                return (
                    <li
                        key={passo.id}
                        className={`${styles.cardPasso} ${passou ? styles.cardSucesso : styles.cardFalha
                        }`}
                    >
                        <div className={styles.linhaPrincipal}>
                            <div className={styles.infoEsquerda}>
                                <span
                                    className={`${styles.iconeStatus} ${passou
                                        ? styles.iconeSucesso
                                        : styles.iconeFalha
                                    }`}
                                    aria-hidden="true"
                                >
                                    {passou ? (
                                        <CheckCircle2 size={20}/>
                                    ) : (
                                        <XCircle size={20}/>
                                    )}
                                </span>

                                <div className={styles.textosPassoWrapper}>
                                    <h3 className={styles.tituloPasso}>
                                        #{numeroFormatado} - {passo.titulo}
                                    </h3>
                                    {passo.descricao && (
                                        <p className={styles.descricaoPasso}>
                                            {passo.descricao}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className={styles.infoDireita}>
                                <span className={styles.tempoExecucao}>
                                    <Clock size={13} aria-hidden="true"/>
                                    <span>
                                        {passo.tempoExecucaoLabel ||
                                            `${passo.tempoExecucaoMs}ms`}
                                    </span>
                                </span>

                                <span
                                    className={`${styles.badgeStatus} ${passou
                                        ? styles.badgePassou
                                        : styles.badgeNaoPassou
                                    }`}
                                >
                                    {passou ? "PASSOU" : "NÃO PASSOU"}
                                </span>
                            </div>
                        </div>

                        {imagens.length > 0 && (() => {
                            const chaves = imagens.map(
                                (img) => `${passo.id}-${img.tipo}-${img.url}`
                            );
                            const todasFalharam = chaves.every((chave) =>
                                Boolean(imagensComFalha[chave])
                            );

                            return (
                                <details className={styles.evidencias}>
                                    <summary className={styles.evidenciasResumo}>
                                        <ImageIcon size={14} aria-hidden="true" />
                                        {todasFalharam
                                            ? "Evidências indisponíveis neste servidor"
                                            : `Ver evidências (${imagens.length})`}
                                    </summary>

                                    {todasFalharam ? (
                                        <div className={styles.avisoEvidenciaAusente}>
                                            Os arquivos de captura desta execução não foram encontrados no servidor.
                                        </div>
                                    ) : (
                                        <div className={styles.galeria}>
                                            {imagens.map((img, index) => {
                                                const chaveImagem = chaves[index];
                                                const falhou = Boolean(imagensComFalha[chaveImagem]);

                                                return (
                                                    <figure key={`${passo.id}-${img.tipo}`} className={styles.figura}>
                                                        {falhou ? (
                                                            <div className={styles.imagemIndisponivel}>
                                                                Captura não encontrada ({img.label})
                                                            </div>
                                                        ) : (
                                                            <a href={img.url} target="_blank" rel="noopener noreferrer">
                                                                <img
                                                                    src={img.url}
                                                                    alt={`Screenshot ${img.label.toLowerCase()} do passo ${numeroFormatado}: ${passo.titulo}`}
                                                                    className={styles.imagem}
                                                                    loading="lazy"
                                                                    onError={() =>
                                                                        setImagensComFalha((prev) =>
                                                                            prev[chaveImagem]
                                                                                ? prev
                                                                                : { ...prev, [chaveImagem]: true }
                                                                        )
                                                                    }
                                                                />
                                                            </a>
                                                        )}
                                                        <figcaption className={styles.legendaImagem}>{img.label}</figcaption>
                                                    </figure>
                                                );
                                            })}
                                        </div>
                                    )}
                                </details>
                            );
                        })()}

                        {!passou && (passo.erroDetalhe || (passo.tags && passo.tags.length > 0)) && (
                            <div className={styles.detalheFalha}>
                                {passo.erroDetalhe && (
                                    <div className={styles.caixaErro}>
                                        <AlertCircle
                                            size={16}
                                            className={styles.iconeErro}
                                            aria-hidden="true"
                                        />
                                        <p className={styles.textoErro}>
                                            {passo.erroDetalhe}
                                        </p>
                                    </div>
                                )}

                                {passo.tags && passo.tags.length > 0 && (
                                    <div className={styles.tagsRodape}>
                                        {passo.tags.map((tag, index) => (
                                            <span
                                                key={`${passo.id}-tag-${index}`}
                                                className={`${styles.tag} ${index === 0
                                                    ? styles.tagDestaque
                                                    : styles.tagCritico
                                                }`}
                                            >
                                                {tag}
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </li>
                );
            })}
        </ul>
    );
};

export default ResultStepList;