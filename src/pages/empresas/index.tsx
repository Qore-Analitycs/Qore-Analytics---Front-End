import { useState } from "react";
import type { DadosFiltroEmpresas } from "@/@types/empresa";
import AppLayout from "@/components/layout/AppLayout";
import Botao from "@/components/botao/botao";
import FiltroPesquisa from "@/components/filtroPesquisa/filtroPesquisa";
import Lista from "@/components/lista/lista";
import ModalCriarEmpresa from "@/components/modalCriarEmpresa/ModalCriarEmpresa";
import { useEmpresa } from "@/hooks/useEmpresa";
import { converterFiltrosEmpresaParaApi } from "@/services/empresa";
import styles from "./empresas.module.css";

export default function EmpresasPage() {
  const [modalAberto, setModalAberto] = useState<boolean>(false);
  const { buscarEmpresas } = useEmpresa({ carregarAutomaticamente: false });

  const handleBuscarEmpresas = (filtrosFormulario: DadosFiltroEmpresas) => {
    const filtrosApi = converterFiltrosEmpresaParaApi(filtrosFormulario);
    void buscarEmpresas(filtrosApi, filtrosFormulario.status);
  };

  return (
    <AppLayout maxWidth="1520px" containerClassName={styles.container}>
      <main className={styles.containerInterno}>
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
          <FiltroPesquisa
            variante="empresas"
            onBuscar={handleBuscarEmpresas}
          />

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
