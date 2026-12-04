import React, { useState } from "react";
import type { AssinarExecucaoResponse } from "@/@types/playwright";
import ModalAssinatura, {
    type DadosAssinanteAssinatura,
} from "@/components/modalAssinatura/ModalAssinatura";
import { toastInfo } from "@/utils/toast";
import Botao from "../botao/botao";
import ResultSummary from "./ResultSummary/ResultSummary";
import ResultStepList from "./ResultStepList/ResultStepList";
import { DadosResultadoTeste, FiltroResultado } from "./types";
import styles from "./testResult.module.css";

export type TestResultProps = {
    resultado: DadosResultadoTeste;
    execucaoId?: number | null;
    tituloDocumento?: string;
    assinante?: DadosAssinanteAssinatura;
    readOnly?: boolean;
    mode?: "edit" | "view";
    onAssinado?: (avaliacao: AssinarExecucaoResponse) => void;
};

const TestResult = ({
    resultado,
    execucaoId = null,
    tituloDocumento,
    assinante,
    readOnly = false,
    mode = "edit",
    onAssinado,
}: TestResultProps) => {
    const isReadOnly = readOnly || mode === "view";
    const [filtroAtivo, setFiltroAtivo] = useState<FiltroResultado>("TODOS");
    const [modalAssinaturaAberto, setModalAssinaturaAberto] = useState(false);

    const total = resultado.passos.length;
    const passaram = resultado.passos.filter(
        (passo) => passo.status === "PASSOU"
    ).length;
    const naoPassaram = total - passaram;
    const taxaSucesso = total > 0 ? Math.round((passaram / total) * 100) : 0;

    const handleAbrirModalAssinatura = () => {
        if (!execucaoId || execucaoId <= 0) {
            toastInfo(
                "Execute o teste com IA primeiro para gerar a execução e liberar a assinatura do documento."
            );
            return;
        }

        setModalAssinaturaAberto(true);
    };

    return (
        <section className={styles.folhaSulfite} aria-label="Resultado do Teste">
            <ResultSummary
                total={total}
                passaram={passaram}
                naoPassaram={naoPassaram}
                taxaSucesso={taxaSucesso}
            />

            <div className={styles.abasFiltro} role="tablist" aria-label="Filtrar resultados por status">
                <button
                    type="button"
                    role="tab"
                    aria-selected={filtroAtivo === "TODOS"}
                    className={`${styles.aba} ${filtroAtivo === "TODOS" ? styles.abaAtiva : ""
                        }`}
                    onClick={() => setFiltroAtivo("TODOS")}
                >
                    Todos ({total})
                </button>

                <button
                    type="button"
                    role="tab"
                    aria-selected={filtroAtivo === "PASSOU"}
                    className={`${styles.aba} ${filtroAtivo === "PASSOU" ? styles.abaAtiva : ""
                        }`}
                    onClick={() => setFiltroAtivo("PASSOU")}
                >
                    Passaram ({passaram})
                </button>

                <button
                    type="button"
                    role="tab"
                    aria-selected={filtroAtivo === "NAO_PASSOU"}
                    className={`${styles.aba} ${filtroAtivo === "NAO_PASSOU" ? styles.abaAtiva : ""
                        }`}
                    onClick={() => setFiltroAtivo("NAO_PASSOU")}
                >
                    Não Passaram ({naoPassaram})
                </button>
            </div>

            <ResultStepList
                passos={resultado.passos}
                filtroAtivo={filtroAtivo}
            />

            {!isReadOnly && (
                <>
                    <footer className={styles.rodape}>
                        <div className={styles.botaoWrapper}>
                            <Botao
                                type="button"
                                texto="Assinar Roteiro"
                                variante="laranja"
                                tamanho="compacto"
                                onPress={handleAbrirModalAssinatura}
                            />
                        </div>
                    </footer>

                    <ModalAssinatura
                        isOpen={modalAssinaturaAberto}
                        onClose={() => setModalAssinaturaAberto(false)}
                        execucaoId={execucaoId}
                        tituloDocumento={tituloDocumento}
                        assinante={assinante}
                        onAssinado={onAssinado}
                    />
                </>
            )}
        </section>
    );
};

export default TestResult;