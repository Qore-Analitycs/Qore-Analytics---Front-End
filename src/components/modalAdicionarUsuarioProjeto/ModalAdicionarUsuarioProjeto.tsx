import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { faFolderOpen, faUser } from "@fortawesome/free-solid-svg-icons";
import type { Projeto } from "@/@types/projeto";
import type { Usuario } from "@/@types/usuario";
import Botao from "@/components/botao/botao";
import Select, { type OpcaoSelect } from "@/components/select/select";
import { useProjeto } from "@/hooks/useProjeto";
import { normalizarTextoCargo } from "@/services/permissoes";
import { ProjetoService } from "@/services/projetoService";
import { UsuarioService } from "@/services/usuarioService";
import { toastErro, toastSucesso } from "@/utils/toast";
import styles from "./ModalAdicionarUsuarioProjeto.module.css";

export interface ModalAdicionarUsuarioProjetoProps {
  aberto: boolean;
  ehAdmin: boolean;
  onFechar: () => void;
  usuarioInicialId?: string;
  usuarioInicial?: Usuario | null;
  onUsuarioAdicionado?: (
    projetoAtualizado: Projeto,
    usuarioId: string
  ) => void;
}

/**
 * Modal exclusivo de administradores para vincular um usuário existente a um projeto.
 */
export default function ModalAdicionarUsuarioProjeto({
  aberto,
  ehAdmin,
  onFechar,
  usuarioInicialId,
  usuarioInicial,
  onUsuarioAdicionado,
}: ModalAdicionarUsuarioProjetoProps) {
  const { adicionarUsuarioProjeto } = useProjeto({
    carregarAutomaticamente: false,
  });

  const usuarioInicialIdLimpo = (usuarioInicialId ?? "").trim();

  const [listaProjetos, setListaProjetos] = useState<Projeto[]>([]);
  const [listaUsuarios, setListaUsuarios] = useState<Usuario[]>([]);
  const [carregandoDados, setCarregandoDados] = useState(false);

  const [projetoSelecionado, setProjetoSelecionado] = useState<
    number | undefined
  >(undefined);
  const [usuarioSelecionado, setUsuarioSelecionado] = useState<string>(
    usuarioInicialIdLimpo
  );
  const [enviando, setEnviando] = useState(false);
  const [tentouEnviar, setTentouEnviar] = useState(false);
  const usuarioInicialRef = useRef(usuarioInicial);

  useEffect(() => {
    usuarioInicialRef.current = usuarioInicial;
  }, [usuarioInicial]);

  const usuarioEfetivoSelecionado = usuarioInicialIdLimpo || usuarioSelecionado;

  const resetarFormulario = useCallback(() => {
    setProjetoSelecionado(undefined);
    setUsuarioSelecionado(usuarioInicialIdLimpo);
    setTentouEnviar(false);
  }, [usuarioInicialIdLimpo]);

  const fecharModal = useCallback(() => {
    if (enviando) return;
    resetarFormulario();
    onFechar();
  }, [enviando, onFechar, resetarFormulario]);

  useEffect(() => {
    if (!aberto || !ehAdmin) {
      return;
    }

    let ativo = true;
    const modalAnteriorAberto = document.body.dataset.modalAberto;
    document.body.dataset.modalAberto = "true";

    const carregarOpcoes = async () => {
      setCarregandoDados(true);
      try {
        const [respostaProjetos, respostaUsuarios] = await Promise.all([
          ProjetoService.listar({ tamanhoPagina: 100 }),
          UsuarioService.listar({ status: true, tamanhoPagina: 100 }),
        ]);

        if (!ativo) return;
        setListaProjetos(respostaProjetos.itens);

        const usuariosCarregados = [...respostaUsuarios.itens];
        const usuarioPreSelecionado = usuarioInicialRef.current;
        if (
          usuarioPreSelecionado &&
          usuarioPreSelecionado.id &&
          usuarioPreSelecionado.ativo &&
          !usuariosCarregados.some(
            (item) => item.id === usuarioPreSelecionado.id
          )
        ) {
          usuariosCarregados.unshift(usuarioPreSelecionado);
        }
        setListaUsuarios(usuariosCarregados);
      } catch (error) {
        console.error("Erro ao carregar dados para vínculo:", error);
        if (ativo) {
          toastErro("Não foi possível carregar projetos e usuários.");
        }
      } finally {
        if (ativo) {
          setCarregandoDados(false);
        }
      }
    };

    void carregarOpcoes();

    return () => {
      ativo = false;
      if (modalAnteriorAberto === undefined) {
        delete document.body.dataset.modalAberto;
      } else {
        document.body.dataset.modalAberto = modalAnteriorAberto;
      }
    };
  }, [aberto, ehAdmin, usuarioInicialIdLimpo]);

  useEffect(() => {
    if (!aberto || !ehAdmin) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !enviando) {
        event.stopImmediatePropagation();
        resetarFormulario();
        onFechar();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [aberto, ehAdmin, enviando, onFechar, resetarFormulario]);

  const projetosDisponiveis = useMemo(() => {
    if (!usuarioInicialIdLimpo) {
      return listaProjetos;
    }
    return listaProjetos.filter(
      (item) =>
        !(item.usuarios ?? []).some((u) => u.id === usuarioInicialIdLimpo)
    );
  }, [listaProjetos, usuarioInicialIdLimpo]);

  const projetoAtual = useMemo(
    () => listaProjetos.find((item) => item.id === projetoSelecionado),
    [listaProjetos, projetoSelecionado]
  );

  const usuariosVinculadosIds = useMemo(
    () => new Set((projetoAtual?.usuarios ?? []).map((u) => u.id)),
    [projetoAtual]
  );

  const opcoesProjeto = useMemo<OpcaoSelect[]>(
    () =>
      projetosDisponiveis.map((item) => ({
        valor: String(item.id),
        texto: item.empresa ? `${item.nome} — ${item.empresa}` : item.nome,
      })),
    [projetosDisponiveis]
  );

  const usuariosDisponiveis = useMemo(
    () =>
      listaUsuarios.filter((usuario) => !usuariosVinculadosIds.has(usuario.id)),
    [listaUsuarios, usuariosVinculadosIds]
  );

  const opcoesUsuario = useMemo<OpcaoSelect[]>(
    () =>
      usuariosDisponiveis.map((usuario) => {
        const cargoTexto = normalizarTextoCargo(usuario.cargo) || "Sem cargo";
        return {
          valor: usuario.id,
          texto: `${usuario.nome} (${cargoTexto}) — ${usuario.email}`,
        };
      }),
    [usuariosDisponiveis]
  );

  if (!aberto || !ehAdmin) {
    return null;
  }

  const handleSelecionarProjeto = (valor: string) => {
    if (!valor) {
      setProjetoSelecionado(undefined);
      return;
    }

    const idNumerico = Number(valor);
    if (Number.isNaN(idNumerico)) {
      setProjetoSelecionado(undefined);
      return;
    }

    setProjetoSelecionado(idNumerico);

    const novoProjeto = listaProjetos.find((item) => item.id === idNumerico);
    const jaVinculado = (novoProjeto?.usuarios ?? []).some(
      (u) => u.id === usuarioEfetivoSelecionado
    );
    if (jaVinculado) {
      setUsuarioSelecionado("");
    }
  };

  async function handleSalvar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (enviando) return;

    if (!ehAdmin) {
      toastErro("Apenas administradores podem adicionar usuários a projetos.");
      return;
    }

    setTentouEnviar(true);

    if (projetoSelecionado === undefined || !usuarioEfetivoSelecionado.trim()) {
      toastErro("Selecione um projeto e um usuário existente.");
      return;
    }

    setEnviando(true);
    try {
      const atualizado = await adicionarUsuarioProjeto(
        projetoSelecionado,
        usuarioEfetivoSelecionado
      );

      if (atualizado) {
        toastSucesso("Usuário adicionado ao projeto com sucesso!");
        const usuarioVinculadoId = usuarioEfetivoSelecionado;
        resetarFormulario();
        onUsuarioAdicionado?.(atualizado, usuarioVinculadoId);
        onFechar();
      }
    } finally {
      setEnviando(false);
    }
  }

  const projetoInvalido = tentouEnviar && projetoSelecionado === undefined;
  const usuarioInvalido =
    tentouEnviar && !usuarioEfetivoSelecionado.trim();
  const semProjetosDisponiveis =
    !carregandoDados &&
    Boolean(usuarioInicialIdLimpo) &&
    projetosDisponiveis.length === 0;
  const semUsuariosDisponiveis =
    !carregandoDados &&
    projetoSelecionado !== undefined &&
    usuariosDisponiveis.length === 0;

  return createPortal(
    <div
      className={styles.fundo}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          fecharModal();
        }
      }}
    >
      <section
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-modal-vincular-usuario"
      >
        <header className={styles.cabecalho}>
          <button
            type="button"
            className={styles.fechar}
            aria-label="Fechar modal"
            onClick={fecharModal}
            disabled={enviando}
          >
            ×
          </button>

          <span className={styles.subtitulo}>Acesso restrito a administradores</span>
          <h2 id="titulo-modal-vincular-usuario">
            Adicionar usuário ao projeto
          </h2>
          <p>
            Selecione um projeto e um usuário já cadastrado para liberar o
            vínculo.
          </p>
        </header>

        <form className={styles.formulario} onSubmit={handleSalvar} noValidate>
          <div
            className={`${styles.campoSelectSuperior} ${
              projetoInvalido ? styles.campoSelectErro : ""
            }`}
          >
            <Select
              id="modal-vincular-projeto"
              label="Projeto"
              placeholder={
                carregandoDados
                  ? "Carregando projetos..."
                  : semProjetosDisponiveis
                    ? "Usuário já vinculado a todos os projetos"
                    : "Selecione um projeto"
              }
              icone={faFolderOpen}
              opcoes={opcoesProjeto}
              value={
                projetoSelecionado !== undefined
                  ? String(projetoSelecionado)
                  : ""
              }
              onChange={handleSelecionarProjeto}
              disabled={enviando || carregandoDados || semProjetosDisponiveis}
            />
          </div>

          <div
            className={`${styles.campoSelect} ${
              usuarioInvalido ? styles.campoSelectErro : ""
            }`}
          >
            <Select
              id="modal-vincular-usuario"
              label="Usuário Existente"
              placeholder={
                carregandoDados
                  ? "Carregando usuários..."
                  : semUsuariosDisponiveis
                    ? "Todos os usuários ativos já estão vinculados"
                    : "Selecione um usuário"
              }
              icone={faUser}
              opcoes={opcoesUsuario}
              value={usuarioEfetivoSelecionado}
              onChange={(valor) => setUsuarioSelecionado(valor)}
              disabled={
                enviando ||
                carregandoDados ||
                semUsuariosDisponiveis ||
                Boolean(usuarioInicialIdLimpo)
              }
            />
          </div>

          {projetoAtual && (
            <div className={styles.resumoMembros}>
              <span className={styles.resumoMembrosTitulo}>
                Usuários vinculados em {projetoAtual.nome} (
                {projetoAtual.totalUsuarios ?? projetoAtual.usuarios?.length ?? 0}
                )
              </span>

              {projetoAtual.usuarios && projetoAtual.usuarios.length > 0 ? (
                <div className={styles.listaChips}>
                  {projetoAtual.usuarios.map((membro) => (
                    <span key={membro.id} className={styles.chipMembro}>
                      {membro.nome}
                      {membro.cargo ? ` (${membro.cargo})` : ""}
                    </span>
                  ))}
                </div>
              ) : (
                <span className={styles.vazioMembros}>
                  Nenhum usuário vinculado ainda.
                </span>
              )}
            </div>
          )}

          <div className={styles.acoes}>
            <Botao
              type="button"
              texto="Cancelar"
              variante="cancelar"
              onClick={fecharModal}
              disabled={enviando}
            />
            <Botao
              texto={enviando ? "Vinculando..." : "Adicionar usuário"}
              type="submit"
              disabled={
                enviando ||
                carregandoDados ||
                semProjetosDisponiveis ||
                semUsuariosDisponiveis
              }
            />
          </div>
        </form>
      </section>
    </div>,
    document.body
  );
}
