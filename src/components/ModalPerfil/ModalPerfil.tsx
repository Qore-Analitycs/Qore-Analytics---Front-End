import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import styles from "./ModalPerfil.module.css";
import Input from "../input/input";
import {
  faBriefcase,
  faBuilding,
  faDiagramProject,
  faEnvelope,
  faLock,
  faUser,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Botao from "../botao/botao";
import { createPortal } from "react-dom";
import { logout } from "@/services/authService";
import { toast } from "react-toastify";
import { useRouter } from "next/router";
import { useUsuario } from "@/hooks/useUsuario";
import { usePermissaoAdmin } from "@/hooks/usePermissaoAdmin";
import * as yup from "yup";
import { atualizarUsuarioSchema } from "@/hooks/useValidacao";
import type {
  AtualizarUsuario,
  ProjetoVinculadoUsuario,
  Usuario,
} from "@/@types/usuario";
import { resolverUrlEvidencia } from "@/services/api";
import {
  cargoEhAdmin,
  extrairCargoDeUsuario,
  normalizarCargo,
  normalizarTextoCargo,
  type PerfilUsuario,
} from "@/services/permissoes";
import {
  extrairMensagemErroUsuario,
  extrairVinculosUsuarioPerfil,
  UsuarioService,
  type VinculosUsuarioPerfil,
} from "@/services/usuarioService";
import ModalAdicionarUsuarioProjeto from "../modalAdicionarUsuarioProjeto/ModalAdicionarUsuarioProjeto";

export type ModalPerfilVariante = "perfil" | "admin";

export interface ModalPerfilProps {
  aberto: boolean;
  onFechar: () => void;
  variante?: ModalPerfilVariante;
  usuarioId?: string | null;
  onAdicionarProjeto?: (usuario: Usuario) => void;
  onUsuarioAtualizado?: (usuario: Usuario) => void;
}

type EstadoVinculosPerfil = {
  carregado: boolean;
  vinculos: VinculosUsuarioPerfil;
  erro: string | null;
};

const VINCULOS_VAZIOS: VinculosUsuarioPerfil = {
  empresas: [],
  projetos: [],
};

export default function ModalPerfil({
  aberto,
  onFechar,
  variante = "perfil",
  usuarioId: usuarioIdAlvo,
  onAdicionarProjeto,
  onUsuarioAtualizado,
}: ModalPerfilProps) {
  const router = useRouter();
  const { ehAdmin, carregandoPermissao } = usePermissaoAdmin();
  const { atualizarU, desativarU } = useUsuario({
    carregarAutomaticamente: false,
    buscarPerfilLogado: false,
  });

  const isVarianteAdmin = variante === "admin";
  const usuarioIdAlvoLimpo = (usuarioIdAlvo ?? "").trim();

  const [usuarioId, setUsuarioId] = useState("");
  const [nome, setNome] = useState<string>("");
  const [email, setEmail] = useState("");
  const [cargo, setCargo] = useState("");
  const [perfilLogado, setPerfilLogado] = useState<PerfilUsuario | null>(null);
  const [pathFoto, setPathFoto] = useState<string | null>(null);

  const [senhaAtual, setSenhaAtual] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmarNovaSenha, setConfirmarNovaSenha] = useState("");

  const [mostrarSenhas, setMostrarSenhas] = useState(false);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [carregando, setCarregando] = useState(false);
  const [estadoVinculos, setEstadoVinculos] = useState<EstadoVinculosPerfil>({
    carregado: false,
    vinculos: VINCULOS_VAZIOS,
    erro: null,
  });
  const [recarregandoVinculos, setRecarregandoVinculos] = useState(false);
  const [tentativaVinculos, setTentativaVinculos] = useState(0);

  // Estado exclusivo da variante Admin (somente leitura)
  const [estadoAdmin, setEstadoAdmin] = useState<{
    chave: string | null;
    usuario: Usuario | null;
    erro: string | null;
  }>({
    chave: null,
    usuario: null,
    erro: null,
  });
  const [urlImagemComErro, setUrlImagemComErro] = useState<string | null>(null);
  const [confirmandoUsuarioId, setConfirmandoUsuarioId] = useState<
    string | null
  >(null);
  const [desativando, setDesativando] = useState(false);
  const [modalAdicionarProjetoAberto, setModalAdicionarProjetoAberto] =
    useState(false);
  const [tentativaAdmin, setTentativaAdmin] = useState(0);

  const onUsuarioAtualizadoRef = useRef(onUsuarioAtualizado);
  useEffect(() => {
    onUsuarioAtualizadoRef.current = onUsuarioAtualizado;
  }, [onUsuarioAtualizado]);

  const chaveRequisicaoAdmin =
    aberto && isVarianteAdmin && !carregandoPermissao && ehAdmin && usuarioIdAlvoLimpo
      ? `${usuarioIdAlvoLimpo}:${tentativaAdmin}`
      : null;

  const erroValidacaoAdmin = !isVarianteAdmin
    ? null
    : carregandoPermissao
      ? null
      : !ehAdmin
        ? "Acesso restrito a administradores."
        : !usuarioIdAlvoLimpo
          ? "Usuário não identificado para visualização."
          : null;

  const carregandoAdmin =
    Boolean(aberto && isVarianteAdmin) &&
    (carregandoPermissao ||
      (erroValidacaoAdmin === null &&
        chaveRequisicaoAdmin !== null &&
        estadoAdmin.chave !== chaveRequisicaoAdmin));

  const erroAdmin =
    erroValidacaoAdmin ??
    (chaveRequisicaoAdmin !== null && estadoAdmin.chave === chaveRequisicaoAdmin
      ? estadoAdmin.erro
      : null);

  const usuarioAdmin =
    chaveRequisicaoAdmin !== null && estadoAdmin.chave === chaveRequisicaoAdmin
      ? estadoAdmin.usuario
      : null;

  const confirmandoDesativacao =
    Boolean(aberto && isVarianteAdmin && usuarioAdmin) &&
    confirmandoUsuarioId === usuarioAdmin?.id;

  // Buscar dados e vínculos do usuário atual quando abrir o modal (variante padrão)
  useEffect(() => {
    if (!aberto || isVarianteAdmin) return;
    let ativo = true;

    async function carregarPerfil() {
      try {
        const dados = await UsuarioService.getMe();
        if (!ativo) return;

        const idAtual = String(dados.id || dados.Id || "").trim();
        const nomeAtual = String(dados.nome || dados.Nome || "").trim();
        const emailAtual = String(dados.email || dados.Email || "").trim();

        setUsuarioId(idAtual);
        setNome(nomeAtual);
        setEmail(emailAtual);
        setCargo(
          normalizarTextoCargo(
            dados.cargo ?? dados.Cargo ?? dados.perfil ?? dados.Perfil ?? ""
          )
        );
        setPerfilLogado(extrairCargoDeUsuario(dados));
        setPathFoto(dados.pathFoto || dados.PathFoto || null);

        try {
          const registros = await UsuarioService.obterRegistrosUsuarioAtual({
            id: idAtual,
            nome: nomeAtual,
            email: emailAtual,
          });
          if (!ativo) return;

          setEstadoVinculos({
            carregado: true,
            vinculos: extrairVinculosUsuarioPerfil(registros),
            erro: null,
          });
        } catch (errorVinculos) {
          console.error(
            "Erro ao carregar empresa e projetos do usuário:",
            errorVinculos
          );
          if (!ativo) return;

          setEstadoVinculos({
            carregado: true,
            vinculos: VINCULOS_VAZIOS,
            erro: "Não foi possível carregar os vínculos.",
          });
        }
      } catch (error) {
        console.error(error);
        if (ativo) {
          setEstadoVinculos({
            carregado: true,
            vinculos: VINCULOS_VAZIOS,
            erro: "Não foi possível carregar os vínculos.",
          });
        }
      } finally {
        if (ativo) {
          setCarregando(false);
          setRecarregandoVinculos(false);
        }
      }
    }

    void carregarPerfil();

    return () => {
      ativo = false;
    };
  }, [aberto, isVarianteAdmin, tentativaVinculos]);

  // Buscar dados do usuário alvo via GET /api/usuarios/{id} na variante Admin
  useEffect(() => {
    if (!chaveRequisicaoAdmin || !usuarioIdAlvoLimpo) {
      return;
    }

    let ativo = true;
    const chaveAlvo = chaveRequisicaoAdmin;

    async function carregarUsuarioPorId() {
      try {
        const dados = await UsuarioService.buscarPorId(usuarioIdAlvoLimpo);
        if (!ativo) return;

        setEstadoAdmin({
          chave: chaveAlvo,
          usuario: dados,
          erro: null,
        });
      } catch (error) {
        if (!ativo) return;
        console.error("Erro ao carregar perfil do usuário alvo:", error);
        setEstadoAdmin({
          chave: chaveAlvo,
          usuario: null,
          erro: extrairMensagemErroUsuario(
            error,
            "Não foi possível carregar os dados do usuário."
          ),
        });
      }
    }

    void carregarUsuarioPorId();

    return () => {
      ativo = false;
    };
  }, [chaveRequisicaoAdmin, usuarioIdAlvoLimpo]);

  const recarregarUsuarioAdminSilencioso = useCallback(async () => {
    if (!chaveRequisicaoAdmin || !usuarioIdAlvoLimpo) return;

    try {
      const dados = await UsuarioService.buscarPorId(usuarioIdAlvoLimpo);
      setEstadoAdmin({
        chave: chaveRequisicaoAdmin,
        usuario: dados,
        erro: null,
      });
      onUsuarioAtualizadoRef.current?.(dados);
    } catch (error) {
      console.error("Erro ao atualizar dados do usuário alvo:", error);
    }
  }, [chaveRequisicaoAdmin, usuarioIdAlvoLimpo]);

  const carregandoVinculos = !estadoVinculos.carregado || recarregandoVinculos;

  const handleRecarregarVinculos = () => {
    setRecarregandoVinculos(true);
    setTentativaVinculos((anterior) => anterior + 1);
  };

  // Logout
  async function logoutUsuario() {
    try {
      await logout();
      router.push("/login");
    } catch (error) {
      toast.error("Erro ao fazer logout");
    }
  }

  // Controle do modal
  useEffect(() => {
    if (!aberto) return;

    const modalAnteriorAberto = document.body.dataset.modalAberto;
    document.body.dataset.modalAberto = "true";

    return () => {
      if (modalAnteriorAberto === undefined) {
        delete document.body.dataset.modalAberto;
      } else {
        document.body.dataset.modalAberto = modalAnteriorAberto;
      }
    };
  }, [aberto]);

  const fecharModalSeguro = useCallback(() => {
    if (desativando || modalAdicionarProjetoAberto) return;
    setConfirmandoUsuarioId(null);
    setModalAdicionarProjetoAberto(false);
    onFechar();
  }, [desativando, modalAdicionarProjetoAberto, onFechar]);

  useEffect(() => {
    if (!aberto || !isVarianteAdmin) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        fecharModalSeguro();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [aberto, isVarianteAdmin, fecharModalSeguro]);

  const vinculosAdmin = useMemo<VinculosUsuarioPerfil>(
    () =>
      usuarioAdmin
        ? extrairVinculosUsuarioPerfil([usuarioAdmin])
        : VINCULOS_VAZIOS,
    [usuarioAdmin]
  );

  const handleAbrirAdicionarProjeto = () => {
    if (!usuarioAdmin || !usuarioAdmin.ativo || desativando) return;

    if (onAdicionarProjeto) {
      onAdicionarProjeto(usuarioAdmin);
      return;
    }

    setModalAdicionarProjetoAberto(true);
  };

  const handleConfirmarDesativacao = async () => {
    if (
      !usuarioAdmin ||
      !usuarioAdmin.ativo ||
      desativando ||
      !chaveRequisicaoAdmin
    ) {
      return;
    }

    setDesativando(true);
    try {
      const sucesso = await desativarU(usuarioAdmin.id);
      if (!sucesso) return;

      const atualizadoFallback: Usuario = { ...usuarioAdmin, ativo: false };
      setEstadoAdmin({
        chave: chaveRequisicaoAdmin,
        usuario: atualizadoFallback,
        erro: null,
      });
      setConfirmandoUsuarioId(null);

      try {
        const atualizadoApi = await UsuarioService.buscarPorId(usuarioAdmin.id);
        setEstadoAdmin({
          chave: chaveRequisicaoAdmin,
          usuario: atualizadoApi,
          erro: null,
        });
        onUsuarioAtualizadoRef.current?.(atualizadoApi);
      } catch {
        onUsuarioAtualizadoRef.current?.(atualizadoFallback);
      }
    } finally {
      setDesativando(false);
    }
  };

  // Atualizar perfil
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setErros({});

    try {
      await atualizarUsuarioSchema.validate(
        {
          nome,
          email,
          senhaAtual,
          novaSenha,
          confirmarNovaSenha,
        },
        {
          abortEarly: false,
        }
      );

      if (novaSenha && novaSenha.trim().length < 8) {
        setErros((prev) => ({
          ...prev,
          novaSenha: "A nova senha deve ter no mínimo 8 caracteres",
        }));
        return;
      }

      if (!usuarioId) {
        toast.error("Não foi possível identificar o usuário.");
        return;
      }

      const dados: AtualizarUsuario = {
        Nome: nome,
        Email: email,
        ...(senhaAtual ? { SenhaAtual: senhaAtual } : {}),
        ...(novaSenha ? { NovaSenha: novaSenha } : {}),
        ...(confirmarNovaSenha
          ? { ConfirmarNovaSenha: confirmarNovaSenha }
          : {}),
      };

      const sucesso = await atualizarU(usuarioId, dados);

      if (sucesso) {
        setSenhaAtual("");
        setNovaSenha("");
        setConfirmarNovaSenha("");

        onFechar();
      }
    } catch (error) {
      if (error instanceof yup.ValidationError) {
        const novosErros: Record<string, string> = {};

        error.inner.forEach((item) => {
          if (item.path) {
            novosErros[item.path] = item.message;
          }
        });

        if (novaSenha && novaSenha.trim().length < 8 && !novosErros.novaSenha) {
          novosErros.novaSenha = "A nova senha deve ter no mínimo 8 caracteres";
        }

        setErros(novosErros);
      }
    }
  }

  if (!aberto) {
    return null;
  }

  if (isVarianteAdmin) {
    const nomeAdminExibicao =
      usuarioAdmin?.nome?.trim() ||
      (carregandoAdmin ? "Carregando..." : "Usuário");
    const emailAdminExibicao =
      usuarioAdmin?.email?.trim() || (carregandoAdmin ? "Carregando..." : "—");
    const cargoAdminExibicao =
      normalizarTextoCargo(usuarioAdmin?.cargo) ||
      (carregandoAdmin ? "Carregando..." : "Sem cargo");
    const imagemBruta = usuarioAdmin?.imagem?.trim() || "";
    const imagemAdminUrl = imagemBruta
      ? resolverUrlEvidencia(imagemBruta) || imagemBruta
      : "";
    const exibirFotoAdmin =
      Boolean(imagemAdminUrl) && urlImagemComErro !== imagemAdminUrl;
    const usuarioAtivo = usuarioAdmin?.ativo ?? false;
    const usuarioAdminEhAdmin = cargoEhAdmin(usuarioAdmin);
    const podeTentarNovamente =
      ehAdmin && Boolean(usuarioIdAlvoLimpo) && Boolean(erroAdmin);

    return (
      <>
        {createPortal(
          <div className={styles.overlay} onClick={fecharModalSeguro}>
            <section
              className={styles.modal}
              onClick={(event) => event.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="titulo-modal"
            >
              {/* COLUNA LATERAL SOMENTE LEITURA */}
              <aside className={`${styles.sidebar} ${styles.sidebarAdmin}`}>
                <div className={styles.avatar}>
                  {exibirFotoAdmin ? (
                    <img
                      src={imagemAdminUrl}
                      alt={`Foto de ${nomeAdminExibicao}`}
                      onError={() => setUrlImagemComErro(imagemAdminUrl)}
                    />
                  ) : (
                    nomeAdminExibicao.trim().charAt(0).toUpperCase() || "U"
                  )}
                </div>

                <h2>{nomeAdminExibicao}</h2>

                <p className={styles.emailSidebar}>{emailAdminExibicao}</p>

                <div className={styles.statusRow}>
                  <span className={styles.roleBadge}>
                    <img src="/func.png" alt="" className={styles.inputIcon} />
                    {cargoAdminExibicao}
                  </span>

                  {usuarioAdmin && (
                    <span
                      className={`${styles.statusBadge} ${
                        !usuarioAtivo ? styles.statusBadgeInativo : ""
                      }`}
                    >
                      {usuarioAtivo ? "Ativo" : "Inativo"}
                    </span>
                  )}
                </div>

                <div className={styles.sidebarDivider}></div>

                <div className={styles.profileInfo}>
                  <div className={styles.metaItem}>
                    <span className={styles.metaLabel}>Empresa</span>
                    {carregandoAdmin ? (
                      <p className={styles.estadoVinculo}>Carregando...</p>
                    ) : erroAdmin ? (
                      <p className={styles.semVinculo}>—</p>
                    ) : vinculosAdmin.empresas.length === 0 ? (
                      <p className={styles.semVinculo}>—</p>
                    ) : (
                      <ul className={styles.listaVinculos}>
                        {vinculosAdmin.empresas.map((empresaNome) => (
                          <li
                            key={empresaNome}
                            className={styles.itemVinculo}
                            title={empresaNome}
                          >
                            {empresaNome}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className={styles.metaItem}>
                    <span className={styles.metaLabel}>Projetos</span>
                    {carregandoAdmin ? (
                      <p className={styles.estadoVinculo}>Carregando...</p>
                    ) : erroAdmin ? (
                      <p className={styles.semVinculo}>—</p>
                    ) : usuarioAdminEhAdmin ? (
                      <ul className={styles.listaVinculos}>
                        <li className={styles.itemVinculo} title="Todos">
                          Todos
                        </li>
                      </ul>
                    ) : vinculosAdmin.projetos.length === 0 ? (
                      <p className={styles.semVinculo}>
                        Nenhum projeto vinculado
                      </p>
                    ) : (
                      <ul className={styles.listaVinculos}>
                        {vinculosAdmin.projetos.map(
                          (
                            projetoItem: ProjetoVinculadoUsuario,
                            indice: number
                          ) => (
                            <li
                              key={
                                projetoItem.id > 0
                                  ? `projeto-${projetoItem.id}`
                                  : `projeto-${indice}-${projetoItem.nome}`
                              }
                              className={styles.itemVinculo}
                              title={projetoItem.nome}
                            >
                              {projetoItem.nome}
                            </li>
                          )
                        )}
                      </ul>
                    )}
                  </div>
                </div>
              </aside>

              {/* ÁREA PRINCIPAL SOMENTE LEITURA */}
              <div className={`${styles.content} ${styles.contentAdmin}`}>
                <div>
                  <header className={styles.cabecalho}>
                    <button
                      type="button"
                      className={styles.fechar}
                      onClick={fecharModalSeguro}
                      disabled={desativando}
                      aria-label="Fechar modal"
                    >
                      ×
                    </button>

                    <p className={styles.eyebrow}>
                      Visualização do administrador
                    </p>

                    <h1 id="titulo-modal">Perfil do usuário</h1>
                  </header>

                  {carregandoAdmin ? (
                    <div className={styles.adminEstadoBox} role="status">
                      <p className={styles.adminEstadoTexto}>
                        Carregando dados do usuário...
                      </p>
                    </div>
                  ) : erroAdmin ? (
                    <div className={styles.adminEstadoBox} role="alert">
                      <p className={styles.adminEstadoErro}>{erroAdmin}</p>
                      <div className={styles.adminEstadoAcoes}>
                        {podeTentarNovamente && (
                          <Botao
                            type="button"
                            variante="laranja"
                            tamanho="compacto"
                            texto="Tentar novamente"
                            onPress={() =>
                              setTentativaAdmin((anterior) => anterior + 1)
                            }
                          />
                        )}
                        <Botao
                          type="button"
                          variante="cancelar"
                          tamanho="compacto"
                          texto="Fechar"
                          onPress={fecharModalSeguro}
                        />
                      </div>
                    </div>
                  ) : usuarioAdmin ? (
                    <div className={styles.adminBody}>
                      <div className={styles.readOnlyField}>
                        <span className={styles.readOnlyLabel}>Nome</span>
                        <div className={styles.readOnlyValueBox}>
                          <FontAwesomeIcon
                            icon={faUser}
                            className={styles.readOnlyIcon}
                          />
                          <span className={styles.readOnlyText}>
                            {usuarioAdmin.nome || "Não informado"}
                          </span>
                        </div>
                      </div>

                      <div className={styles.readOnlyField}>
                        <span className={styles.readOnlyLabel}>Email</span>
                        <div className={styles.readOnlyValueBox}>
                          <FontAwesomeIcon
                            icon={faEnvelope}
                            className={styles.readOnlyIcon}
                          />
                          <span className={styles.readOnlyText}>
                            {usuarioAdmin.email || "Não informado"}
                          </span>
                        </div>
                      </div>

                      <div className={styles.twoColumns}>
                        <div className={styles.readOnlyField}>
                          <span className={styles.readOnlyLabel}>Cargo</span>
                          <div className={styles.readOnlyValueBox}>
                            <FontAwesomeIcon
                              icon={faBriefcase}
                              className={styles.readOnlyIcon}
                            />
                            <span className={styles.readOnlyText}>
                              {normalizarTextoCargo(usuarioAdmin.cargo) ||
                                "Não informado"}
                            </span>
                          </div>
                        </div>

                        <div className={styles.readOnlyField}>
                          <span className={styles.readOnlyLabel}>Status</span>
                          <div className={styles.readOnlyValueBox}>
                            <span
                              className={`${styles.readOnlyStatusDot} ${
                                usuarioAtivo
                                  ? styles.readOnlyStatusDotAtivo
                                  : styles.readOnlyStatusDotInativo
                              }`}
                              aria-hidden="true"
                            />
                            <span className={styles.readOnlyText}>
                              {usuarioAtivo ? "Ativo" : "Inativo"}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className={styles.readOnlyField}>
                        <span className={styles.readOnlyLabel}>Empresa</span>
                        <div className={styles.readOnlyValueBox}>
                          <FontAwesomeIcon
                            icon={faBuilding}
                            className={styles.readOnlyIcon}
                          />
                          <span className={styles.readOnlyText}>
                            {vinculosAdmin.empresas.length > 0
                              ? vinculosAdmin.empresas.join(", ")
                              : "Nenhuma empresa vinculada"}
                          </span>
                        </div>
                      </div>

                      <div className={styles.readOnlyField}>
                        <span className={styles.readOnlyLabel}>
                          Projetos vinculados
                        </span>
                        <div className={styles.projetosReadOnlyBox}>
                          {usuarioAdminEhAdmin ? (
                            <span className={styles.projetoChipReadOnly}>
                              <FontAwesomeIcon
                                icon={faDiagramProject}
                                className={styles.readOnlyIcon}
                              />
                              Todos
                            </span>
                          ) : vinculosAdmin.projetos.length > 0 ? (
                            vinculosAdmin.projetos.map(
                              (
                                projetoItem: ProjetoVinculadoUsuario,
                                indice: number
                              ) => (
                                <span
                                  key={
                                    projetoItem.id > 0
                                      ? `admin-projeto-${projetoItem.id}`
                                      : `admin-projeto-${indice}-${projetoItem.nome}`
                                  }
                                  className={styles.projetoChipReadOnly}
                                >
                                  <FontAwesomeIcon
                                    icon={faDiagramProject}
                                    className={styles.readOnlyIcon}
                                  />
                                  {projetoItem.nome}
                                </span>
                              )
                            )
                          ) : (
                            <p className={styles.semProjetosReadOnly}>
                              Nenhum projeto vinculado
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>

                {!carregandoAdmin && !erroAdmin && usuarioAdmin && (
                  <>
                    {confirmandoDesativacao ? (
                      <div className={styles.confirmacaoBox} role="alert">
                        <p className={styles.confirmacaoTexto}>
                          Deseja realmente desativar {usuarioAdmin.nome}?
                        </p>
                        <div className={styles.confirmacaoAcoes}>
                          <Botao
                            type="button"
                            variante="cancelar"
                            tamanho="compacto"
                            texto="Cancelar"
                            disabled={desativando}
                            onPress={() => setConfirmandoUsuarioId(null)}
                          />
                          <Botao
                            type="button"
                            variante="vermelho"
                            tamanho="compacto"
                            className={styles.botaoConfirmarDesativar}
                            texto={
                              desativando
                                ? "Desativando..."
                                : "Confirmar desativação"
                            }
                            disabled={desativando}
                            onPress={() => void handleConfirmarDesativacao()}
                          />
                        </div>
                      </div>
                    ) : (
                      <div className={styles.adminActions}>
                        <Botao
                          type="button"
                          variante="laranja"
                          tamanho="compacto"
                          texto="Adicionar a um projeto"
                          disabled={desativando || !usuarioAtivo}
                          title={
                            !usuarioAtivo
                              ? "Usuário inativo não pode ser adicionado a projetos"
                              : undefined
                          }
                          onPress={handleAbrirAdicionarProjeto}
                        />

                        <Botao
                          type="button"
                          variante="cancelar"
                          tamanho="compacto"
                          className={styles.botaoDesativar}
                          texto={
                            usuarioAtivo
                              ? desativando
                                ? "Desativando..."
                                : "Desativar usuário"
                              : "Usuário desativado"
                          }
                          disabled={desativando || !usuarioAtivo}
                          onPress={() =>
                            setConfirmandoUsuarioId(usuarioAdmin.id)
                          }
                        />
                      </div>
                    )}
                  </>
                )}
              </div>
            </section>
          </div>,
          document.body
        )}

        {ehAdmin && !onAdicionarProjeto && (
          <ModalAdicionarUsuarioProjeto
            aberto={aberto && modalAdicionarProjetoAberto}
            ehAdmin={ehAdmin}
            usuarioInicialId={usuarioAdmin?.id}
            usuarioInicial={usuarioAdmin}
            onFechar={() => setModalAdicionarProjetoAberto(false)}
            onUsuarioAdicionado={() => {
              void recarregarUsuarioAdminSilencioso();
            }}
          />
        )}
      </>
    );
  }

  return createPortal(
    <div className={styles.overlay} onClick={onFechar}>
      <section
        className={styles.modal}
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-modal"
      >
        {/* COLUNA LATERAL */}
        <aside className={styles.sidebar}>
          {/* Avatar */}
          <div className={styles.avatar}>
            {pathFoto ? (
              <img src={pathFoto} alt="Foto de perfil" />
            ) : (
              nome.trim().charAt(0).toUpperCase() || "M"
            )}
          </div>

          <h2>{carregando ? "Carregando..." : nome}</h2>

          <p className={styles.emailSidebar}>{email}</p>

          {/* Identificação do usuário */}
          <div className={styles.statusRow}>
            <span className={styles.roleBadge}>
              <img src="/func.png" alt="" className={styles.inputIcon} />
              {cargo || "Função"}
            </span>

            <span className={styles.statusBadge}>Ativo</span>
          </div>

          <div className={styles.sidebarDivider}></div>

          <div className={styles.profileInfo}>
            <div className={styles.metaItem}>
              <span className={styles.metaLabel}>Empresa</span>
              {carregandoVinculos ? (
                <p className={styles.estadoVinculo}>Carregando...</p>
              ) : estadoVinculos.erro ? (
                <div className={styles.erroVinculoBox}>
                  <p className={styles.erroVinculoTexto}>
                    {estadoVinculos.erro}
                  </p>
                  <button
                    type="button"
                    className={styles.btnRecarregarVinculos}
                    onClick={handleRecarregarVinculos}
                  >
                    Tentar novamente
                  </button>
                </div>
              ) : estadoVinculos.vinculos.empresas.length === 0 ? (
                <p className={styles.semVinculo}>—</p>
              ) : (
                <ul className={styles.listaVinculos}>
                  {estadoVinculos.vinculos.empresas.map((empresaNome) => (
                    <li
                      key={empresaNome}
                      className={styles.itemVinculo}
                      title={empresaNome}
                    >
                      {empresaNome}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className={styles.metaItem}>
              <span className={styles.metaLabel}>Projeto</span>
              {perfilLogado === "ADMIN" || normalizarCargo(cargo) === "ADMIN" ? (
                <ul className={styles.listaVinculos}>
                  <li className={styles.itemVinculo} title="Todos">
                    Todos
                  </li>
                </ul>
              ) : carregandoVinculos ? (
                <p className={styles.estadoVinculo}>Carregando...</p>
              ) : estadoVinculos.erro ? (
                <p className={styles.semVinculo}>—</p>
              ) : estadoVinculos.vinculos.projetos.length === 0 ? (
                <p className={styles.semVinculo}>Nenhum projeto vinculado</p>
              ) : (
                <ul className={styles.listaVinculos}>
                  {estadoVinculos.vinculos.projetos.map(
                    (projetoItem: ProjetoVinculadoUsuario, indice: number) => (
                      <li
                        key={
                          projetoItem.id > 0
                            ? `projeto-${projetoItem.id}`
                            : `projeto-${indice}-${projetoItem.nome}`
                        }
                        className={styles.itemVinculo}
                        title={projetoItem.nome}
                      >
                        {projetoItem.nome}
                      </li>
                    )
                  )}
                </ul>
              )}
            </div>
          </div>

          <div className={styles.containerLogout} onClick={logoutUsuario}>
            <Botao tamanho="compacto" texto="Logout" variante="alternativo" />
          </div>
        </aside>

        {/* ÁREA PRINCIPAL */}
        <div className={styles.content}>
          <header className={styles.cabecalho}>
            <button
              type="button"
              className={styles.fechar}
              onClick={onFechar}
              aria-label="Fechar modal"
            >
              ×
            </button>

            <p className={styles.eyebrow}>Meu perfil</p>

            <h1 id="titulo-modal">Edite seu perfil</h1>
          </header>

          {/* FORMULÁRIO */}
          <form className={styles.form} onSubmit={handleSubmit} noValidate>
            {/* Nome */}
            <div className={styles.field}>
              <Input
                label="Nome"
                tamanho="compacto"
                placeholder="Nome completo"
                icone={faUser}
                value={nome}
                onChange={(e) => setNome(e.target.value)}
              />

              {erros.nome && (
                <p className={styles.feedbackError}>{erros.nome}</p>
              )}
            </div>

            {/* Email */}
            <div className={styles.field}>
              <Input
                label="Email"
                tamanho="compacto"
                placeholder="email@email.com"
                icone={faEnvelope}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />

              {erros.email && (
                <p className={styles.feedbackError}>{erros.email}</p>
              )}
            </div>

            {/* ALTERAÇÃO DE SENHA */}
            <div className={styles.sectionHeading}>
              <span>Alterar senha</span>
            </div>

            {/* Senha atual */}
            <div className={styles.field}>
              <Input
                label="Senha atual"
                placeholder="********"
                icone={faLock}
                type={mostrarSenhas ? "text" : "password"}
                tamanho="compacto"
                value={senhaAtual}
                onChange={(e) => setSenhaAtual(e.target.value)}
              />

              {erros.senhaAtual && (
                <p className={styles.feedbackError}>{erros.senhaAtual}</p>
              )}
            </div>

            {/* Nova senha e confirmação */}
            <div className={styles.twoColumns}>
              <div className={styles.field}>
                <Input
                  label="Nova senha"
                  tamanho="compacto"
                  placeholder="Digite sua senha"
                  icone={faLock}
                  type={mostrarSenhas ? "text" : "password"}
                  value={novaSenha}
                  onChange={(e) => setNovaSenha(e.target.value)}
                />

                {erros.novaSenha && (
                  <p className={styles.feedbackError}>{erros.novaSenha}</p>
                )}
              </div>

              <div className={styles.field}>
                <Input
                  label="Confirmar nova senha"
                  tamanho="compacto"
                  placeholder="Repita a senha"
                  icone={faLock}
                  type={mostrarSenhas ? "text" : "password"}
                  value={confirmarNovaSenha}
                  onChange={(e) => setConfirmarNovaSenha(e.target.value)}
                />

                {erros.confirmarNovaSenha && (
                  <p className={styles.feedbackError}>
                    {erros.confirmarNovaSenha}
                  </p>
                )}
              </div>
            </div>
            {/* BOTÕES */}
            <div className={styles.formActions}>
              <div className={styles.containerBotao} onClick={onFechar}>
                <Botao
                  variante="cancelar"
                  texto="Cancelar"
                  tamanho="compacto"
                />
              </div>

              <div className={styles.containerBotao}>
                <Botao
                  type="submit"
                  disabled={carregando}
                  variante="laranja"
                  texto="Salvar alterações"
                  tamanho="compacto"
                />
              </div>
            </div>
          </form>
        </div>
      </section>
    </div>,
    document.body
  );
}