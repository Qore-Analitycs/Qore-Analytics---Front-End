import React, { useState } from "react";
import { Check, Pencil, X } from "lucide-react";
import { ResumoRoteiro } from "../types";
import styles from "./TestMetadata.module.css";

export type TestMetadataProps = {
    resumo: ResumoRoteiro;
    onAlterarResumo?: (novoResumo: ResumoRoteiro) => void;
};

const TestMetadata = ({
    resumo,
    onAlterarResumo,
}: TestMetadataProps) => {
    const [editando, setEditando] = useState(false);
    const [focoRascunho, setFocoRascunho] = useState(resumo.focoTeste);

    const handleSalvar = () => {
        if (onAlterarResumo) {
            onAlterarResumo({
                ...resumo,
                focoTeste: focoRascunho.trim() || resumo.focoTeste,
            });
        }
        setEditando(false);
    };

    const handleCancelar = () => {
        setFocoRascunho(resumo.focoTeste);
        setEditando(false);
    };

    return (
        <section className={styles.cardMetadados}>
            <div className={styles.cabecalhoSecao}>
                <span className={styles.tagSecao}>Resumo do Teste</span>
                <div className={styles.acoesSecao}>
                    {editando ? (
                        <>
                            <button
                                type="button"
                                onClick={handleSalvar}
                                className={`${styles.btnIcone} ${styles.btnSalvar}`}
                                title="Salvar foco do teste"
                                aria-label="Salvar foco do teste"
                            >
                                <Check size={16} />
                            </button>
                            <button
                                type="button"
                                onClick={handleCancelar}
                                className={`${styles.btnIcone} ${styles.btnCancelar}`}
                                title="Cancelar edição"
                                aria-label="Cancelar edição"
                            >
                                <X size={16} />
                            </button>
                        </>
                    ) : (
                        <button
                            type="button"
                            onClick={() => {
                                setFocoRascunho(resumo.focoTeste);
                                setEditando(true);
                            }}
                            className={styles.btnIconeEditar}
                            title="Editar foco do teste"
                            aria-label="Editar foco do teste"
                        >
                            <Pencil size={15} />
                        </button>
                    )}
                </div>
            </div>

            <div className={styles.focoContainer}>
                <span className={styles.rotulo}>Foco do teste</span>
                {editando ? (
                    <input
                        type="text"
                        value={focoRascunho}
                        onChange={(e) => setFocoRascunho(e.target.value)}
                        className={styles.inputMetadado}
                        placeholder="Ex: Caminho Feliz"
                    />
                ) : (
                    <div className={styles.valorLinha}>
                        <span className={styles.pontoLaranja} aria-hidden="true">
                            ●
                        </span>
                        <span className={styles.valorTexto}>
                            {resumo.focoTeste?.trim() || "Não definido"}
                        </span>
                    </div>
                )}
            </div>
        </section>
    );
};

export default TestMetadata;
