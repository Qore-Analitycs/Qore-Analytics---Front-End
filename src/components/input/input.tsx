import React, { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import styles from "./input.module.css";

export type InputTamanho = "padrao" | "compacto";

type BaseInputProps = {
    label?: string;
    placeholder?: string;
    icone?: IconDefinition;
    temIcone?: boolean;
    erro?: string;
    multiline?: boolean;
    rows?: number;
    tamanho?: InputTamanho;
    evitarAutofill?: boolean;
};

type InputProps = BaseInputProps &
    React.InputHTMLAttributes<HTMLInputElement | HTMLTextAreaElement>;

const Input = ({
    label,
    placeholder,
    icone,
    temIcone = true,
    erro,
    multiline = false,
    rows = 4,
    tamanho = "padrao",
    evitarAutofill = false,
    id,
    ...rest
}: InputProps) => {
    const [autofillDesbloqueado, setAutofillDesbloqueado] = useState(false);

    const classeTamanhoWrapper =
        tamanho === "compacto" ? styles.inputWrapperCompacto : "";
    const classeTamanhoContainer =
        tamanho === "compacto" ? styles.containerCompacto : "";
    const classeTamanhoLabel =
        tamanho === "compacto" ? styles.labelCompacto : "";

    const inputProps = rest as React.InputHTMLAttributes<HTMLInputElement>;
    const somenteLeituraEfetivo = evitarAutofill
        ? Boolean(inputProps.readOnly) || !autofillDesbloqueado
        : inputProps.readOnly;

    const handleInputFocus = (event: React.FocusEvent<HTMLInputElement>) => {
        if (evitarAutofill && !autofillDesbloqueado) {
            setAutofillDesbloqueado(true);
        }
        inputProps.onFocus?.(event);
    };

    return (
        <>
            <div className={`${styles.container} ${classeTamanhoContainer}`}>
                {label && (
                    <label
                        htmlFor={id}
                        className={`${styles.label} ${classeTamanhoLabel}`}
                    >
                        {label}
                    </label>
                )}

                <div
                    className={`${styles.inputWrapper} ${
                        multiline ? styles.textareaWrapper : ""
                    } ${classeTamanhoWrapper} ${erro ? styles.inputErro : ""}`}
                >
                    {temIcone && icone && (
                        <span className={styles.icone}>
                            <FontAwesomeIcon icon={icone} />
                        </span>
                    )}

                    {multiline ? (
                        <textarea
                            id={id}
                            rows={rows}
                            className={`${styles.input} ${styles.textarea}`}
                            placeholder={placeholder}
                            {...(rest as React.TextareaHTMLAttributes<HTMLTextAreaElement>)}
                        />
                    ) : (
                        <input
                            id={id}
                            className={styles.input}
                            placeholder={placeholder}
                            {...inputProps}
                            readOnly={somenteLeituraEfetivo}
                            onFocus={handleInputFocus}
                        />
                    )}
                </div>

                {erro && <span className={styles.mensagemErro}>{erro}</span>}
            </div>
        </>
    );
};

export default Input;
