import { useCallback, useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { faBuilding } from "@fortawesome/free-solid-svg-icons";
import Botao from "@/components/botao/botao";
import Input from "@/components/input/input";
import { useEmpresa } from "@/hooks/useEmpresa";
import { toastErro, toastSucesso } from "@/utils/toast";
import styles from "./ModalCriarEmpresa.module.css";

interface ModalCriarEmpresaProps {
  isOpen: boolean;
  onClose: () => void;
}

function ModalCriarEmpresaConteudo({
  onClose,
}: Omit<ModalCriarEmpresaProps, "isOpen">) {
  // Ajuste o nome da função abaixo conforme o que você exporta no seu hook useEmpresa
  const { cadastrarEmpresa } = useEmpresa();

  const [nomeEmpresa, setNomeEmpresa] = useState<string>("");
  const [enviando, setEnviando] = useState<boolean>(false);

  const handleFechar = useCallback(() => {
    if (enviando) return;
    onClose();
  }, [enviando, onClose]);

  useEffect(() => {
    document.body.dataset.modalAberto = "true";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        handleFechar();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      delete document.body.dataset.modalAberto;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [handleFechar]);

  async function handleSalvar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (enviando) return;

    const nomeLimpo = nomeEmpresa.trim();
    if (!nomeLimpo) {
      toastErro("Atenção, preencha o nome da empresa");
      return;
    }

    setEnviando(true);
    try {
      const sucesso = await cadastrarEmpresa({ nome: nomeLimpo });

      if (sucesso) {
        toastSucesso("Empresa cadastrada com sucesso!");
        onClose();
      }
    } finally {
      setEnviando(false);
    }
  }

  return createPortal(
    <div
      className={styles.fundo}
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          handleFechar();
        }
      }}
    >
      <section
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-modal-criar-empresa"
      >
        <header className={styles.cabecalho}>
          <button
            type="button"
            className={styles.fechar}
            aria-label="Fechar modal"
            onClick={handleFechar}
            disabled={enviando}
          >
            ×
          </button>

          <h2 id="titulo-modal-criar-empresa">Cadastrar nova empresa</h2>
        </header>

        <form className={styles.formulario} onSubmit={handleSalvar} noValidate>
          <Input
            id="modal-nome-empresa"
            label="Nome da Empresa"
            tamanho="compacto"
            icone={faBuilding}
            placeholder="Ex: Qore Tecnologia"
            value={nomeEmpresa}
            onChange={(event) => setNomeEmpresa(event.target.value)}
            disabled={enviando}
          />

          <div className={styles.acoes}>
            <Botao
              type="button"
              texto="Cancelar"
              variante="cancelar"
              onClick={handleFechar}
              disabled={enviando}
            />
            <Botao
              texto={enviando ? "Criando..." : "Cadastrar empresa"}
              type="submit"
              disabled={enviando}
            />
          </div>
        </form>
      </section>
    </div>,
    document.body
  );
}

export default function ModalCriarEmpresa({
  isOpen,
  ...rest
}: ModalCriarEmpresaProps) {
  if (!isOpen) return null;
  return <ModalCriarEmpresaConteudo {...rest} />;
}