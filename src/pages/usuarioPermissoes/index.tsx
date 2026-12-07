import { useMemo, useState } from "react";
import Head from "next/head";
import type { Usuario } from "@/@types/usuario";
import AppLayout from "@/components/layout/AppLayout";
import Botao from "@/components/botao/botao";
import Card from "@/components/card/card";
import FiltroPesquisa, {
  type DadosFiltro,
} from "@/components/filtroPesquisa/filtroPesquisa";
import type { OpcaoSelect } from "@/components/select/select";
import Lista from "@/components/lista/lista";
import ModalPerfil from "@/components/ModalPerfil/ModalPerfil";
import ModalUsuario from "@/components/modalUsuario/ModalUsuario";
import { usePermissaoAdmin } from "@/hooks/usePermissaoAdmin";
import { useProjeto } from "@/hooks/useProjeto";
import { useUsuario } from "@/hooks/useUsuario";
import { converterFiltrosUsuarioParaApi } from "@/services/usuarioService";
import styles from "./usuarioPermissoes.module.css";

export default function UsuarioPermissoes() {
  const [modalAberto, setModalAberto] = useState(false);
  const [usuarioSelecionadoId, setUsuarioSelecionadoId] = useState<
    string | null
  >(null);

  const { ehAdmin } = usePermissaoAdmin();
  const { projetos = [] } = useProjeto();

  const {
    u,
    carregando,
    filtrosAtivos,
    pagina,
    totalPaginas,
    buscarUsuarios,
    listarU,
    mudarPagina,
  } = useUsuario({
    buscarPerfilLogado: false,
    tamanhoPagina: 10,
  });

  const opcoesProjeto = useMemo<OpcaoSelect[]>(
    () => [
      { valor: "todos", texto: "Todos os projetos" },
      ...projetos.map((item) => ({
        valor: String(item.id),
        texto: item.nome,
      })),
    ],
    [projetos]
  );

  const handleBuscarUsuarios = (filtrosFormulario: DadosFiltro) => {
    const filtrosApi = converterFiltrosUsuarioParaApi(filtrosFormulario);
    void buscarUsuarios(filtrosApi);
  };

  const handleUsuarioCriado = () => {
    setModalAberto(false);
    void listarU(filtrosAtivos, 1);
  };

  const handleSelecionarUsuario = (usuario: Usuario) => {
    if (!ehAdmin) return;
    const idLimpo = usuario.id?.trim();
    if (!idLimpo) return;
    setUsuarioSelecionadoId(idLimpo);
  };

  const handleUsuarioAtualizado = () => {
    void listarU(filtrosAtivos, pagina);
  };

  const algumModalAberto = modalAberto || Boolean(usuarioSelecionadoId);

  return (
    <>
      <main
        className={`${styles.main} ${algumModalAberto ? styles.mainBlur : ""}`}
      >
        <Head>
          <title>Usuário e Permissões | Qore Analytics</title>
        </Head>

        <AppLayout maxWidth="1520px" containerClassName={styles.container}>
          <header className={styles.containerTexto}>
            <div className={styles.texto}>
              <h1 className={styles.titulo}>Gerenciamento de Usuário</h1>
            </div>
            <div className={styles.containerBotao}>
              <Botao
                texto="+ Criar novo usuário"
                tamanho="compacto"
                onPress={() => setModalAberto(true)}
              />
            </div>
          </header>

          <Card />

          <FiltroPesquisa
            variante="usuarios"
            opcoesProjeto={opcoesProjeto}
            onBuscar={handleBuscarUsuarios}
          />

          <Lista
            page="usuarioPermissoes"
            usuarios={u}
            carregando={carregando}
            pagina={pagina}
            totalPaginas={totalPaginas}
            onMudarPagina={(novaPagina) => void mudarPagina(novaPagina)}
            onSelecionarUsuario={ehAdmin ? handleSelecionarUsuario : undefined}
          />
        </AppLayout>
      </main>

      <ModalUsuario
        aberto={modalAberto}
        onFechar={() => setModalAberto(false)}
        onUsuarioCriado={handleUsuarioCriado}
      />

      {ehAdmin && (
        <ModalPerfil
          aberto={Boolean(usuarioSelecionadoId)}
          onFechar={() => setUsuarioSelecionadoId(null)}
          variante="admin"
          usuarioId={usuarioSelecionadoId}
          onUsuarioAtualizado={handleUsuarioAtualizado}
        />
      )}
    </>
  );
}