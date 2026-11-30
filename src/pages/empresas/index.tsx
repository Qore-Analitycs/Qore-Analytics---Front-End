import { useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import Botao from "@/components/botao/botao";
import FiltroPesquisa from "@/components/filtroPesquisa/filtroPesquisa";
import Lista from "@/components/lista/lista";
import ModalCriarEmpresa from "@/components/modalCriarEmpresa/ModalCriarEmpresa";
import { toastSucesso } from "@/utils/toast";
import styles from "./empresas.module.css";

export default function EmpresasPage() {
  const [modalAberto, setModalAberto] = useState<boolean>(false);

  async function handleCriarEmpresa(dados: {
    empresa: string;
    nProjetos: number;
    status: string;
  }) {
    // Chame aqui o serviço/hook de criação de empresa (ex.: await cadastrarEmpresa(dados))
    toastSucesso("Empresa cadastrada com sucesso!");
    setModalAberto(false);
  }

  return (
    <AppLayout maxWidth="1520px" containerClassName={styles.container}>
      <main>
        <header className={styles.cabecalho}>
          <h1 className={styles.titulo}>Gerenciamento de Empresa</h1>

          <div className={styles.containerBotao}>
            <Botao
              type="button"
              variante="laranja"
              tamanho="compacto"
              aria-label="Criar nova empresa"
              onClick={() => setModalAberto(true)}
            >
              <span className={styles.conteudoBotaoCriar}>
                <span aria-hidden="true">+</span>
                <span>Criar nova empresa</span>
              </span>
            </Botao>
          </div>
        </header>

        <div className={styles.conteudo}>
          <FiltroPesquisa />

          <Lista page="empresas" />
        </div>
      </main>

      <ModalCriarEmpresa
        isOpen={modalAberto}
        onClose={() => setModalAberto(false)}
      />
    </AppLayout>
  );
}