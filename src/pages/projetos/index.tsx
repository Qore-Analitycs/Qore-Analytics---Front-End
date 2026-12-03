import { useMemo, useState } from "react";
import Head from "next/head";
import type {
  DadosFiltroProjetos,
  OpcaoEmpresaProjeto,
} from "@/@types/projeto";
import AppLayout from "@/components/layout/AppLayout";
import Botao from "@/components/botao/botao";
import FiltroPesquisa from "@/components/filtroPesquisa/filtroPesquisa";
import Lista from "@/components/lista/lista";
import ModalAdicionarUsuarioProjeto from "@/components/modalAdicionarUsuarioProjeto/ModalAdicionarUsuarioProjeto";
import ModalCriarProjetoConteudo from "@/components/modalCriarProjeto/ModalCriarProjeto";
import { useEmpresa } from "@/hooks/useEmpresa";
import { usePermissaoAdmin } from "@/hooks/usePermissaoAdmin";
import { useProjeto } from "@/hooks/useProjeto";
import { converterFiltrosProjetoParaApi } from "@/services/projetoService";
import styles from "./projetos.module.css";

export default function GerenciamentoProjetos() {
  const [modalAberto, setModalAberto] = useState(false);
  const [modalAdicionarUsuarioAberto, setModalAdicionarUsuarioAberto] =
    useState(false);

  const { ehAdmin } = usePermissaoAdmin();
  const { empresas } = useEmpresa();
  const { buscarProjetos } = useProjeto({ carregarAutomaticamente: false });

  const opcoesEmpresa = useMemo<OpcaoEmpresaProjeto[]>(
    () => [
      { valor: "nenhuma", texto: "Nenhuma selecionada" },
      ...empresas.map((item) => ({
        valor: String(item.id),
        texto: item.nome,
      })),
    ],
    [empresas]
  );

  const handleBuscarProjetos = (filtrosFormulario: DadosFiltroProjetos) => {
    const filtrosApi = converterFiltrosProjetoParaApi(filtrosFormulario);
    void buscarProjetos(filtrosApi);
  };

  const algumModalAberto =
    modalAberto || (ehAdmin && modalAdicionarUsuarioAberto);

  return (
    <>
      <Head>
        <title>Gerenciamento de Projeto | Qore Analytics</title>
      </Head>

      <main className={algumModalAberto ? styles.mainBlur : undefined}>
        <AppLayout maxWidth="1520px" containerClassName={styles.container}>
          <header className={styles.cabecalho}>
            <div className={styles.cabecalhoTexto}>
              <h1 className={styles.titulo}>Gerenciamento de Projeto</h1>
            </div>

            <div className={styles.acoesCabecalho}>
              {ehAdmin && (
                <div className={styles.containerBotaoSecundario}>
                  <Botao
                    type="button"
                    texto="+ Adicionar usuário ao projeto"
                    variante="branco"
                    tamanho="compacto"
                    onPress={() => setModalAdicionarUsuarioAberto(true)}
                  />
                </div>
              )}

              <div className={styles.containerBotao}>
                <Botao
                  type="button"
                  texto="+ Criar novo Projeto"
                  variante="laranja"
                  tamanho="compacto"
                  onPress={() => setModalAberto(true)}
                />
              </div>
            </div>
          </header>

          <FiltroPesquisa
            variant="projetos"
            tamanho="compacto"
            opcoesEmpresa={opcoesEmpresa}
            onBuscar={handleBuscarProjetos}
          />

          <Lista page="projetos" />
        </AppLayout>
      </main>

      <ModalCriarProjetoConteudo
        aberto={modalAberto}
        onFechar={() => setModalAberto(false)}
      />

      {ehAdmin && (
        <ModalAdicionarUsuarioProjeto
          aberto={modalAdicionarUsuarioAberto}
          ehAdmin={ehAdmin}
          onFechar={() => setModalAdicionarUsuarioAberto(false)}
        />
      )}
    </>
  );
}
