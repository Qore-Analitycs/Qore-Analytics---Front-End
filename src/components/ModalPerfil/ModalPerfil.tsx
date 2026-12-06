import { useEffect, useState, type FormEvent } from "react";
import styles from "./ModalPerfil.module.css";
import Input from "../input/input";
import { faEnvelope, faLock, faUser } from "@fortawesome/free-solid-svg-icons";
import Botao from "../botao/botao";
import { createPortal } from "react-dom";
import { logout } from "@/services/authService";
import { toast } from "react-toastify";
import { useRouter } from "next/router";
import { useUsuario } from "@/hooks/useUsuario";
import * as yup from "yup";
import { atualizarUsuarioSchema } from "@/hooks/useValidacao";
import type {
  AtualizarUsuario,
  ProjetoVinculadoUsuario,
} from "@/@types/usuario";
import {
  extrairVinculosUsuarioPerfil,
  UsuarioService,
  type VinculosUsuarioPerfil,
} from "@/services/usuarioService";
import { normalizarCargo } from "@/services/permissoes";

interface ModalPerfilProps {
  aberto: boolean;
  onFechar: () => void;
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

export default function ModalPerfil({ aberto, onFechar }: ModalPerfilProps) {
  const router = useRouter();
  const { atualizarU } = useUsuario({
    buscarPerfilLogado: false,
  });

  const [usuarioId, setUsuarioId] = useState("");
  const [nome, setNome] = useState<string>("");
  const [email, setEmail] = useState("");
  const [cargo, setCargo] = useState("");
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

  // Buscar dados e vínculos do usuário atual quando abrir o modal
  useEffect(() => {
    if (!aberto) return;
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
        setCargo(dados.cargo || dados.Cargo || "");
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
  }, [aberto, tentativaVinculos]);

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
    if (aberto) {
      document.body.dataset.modalAberto = "true";
    } else {
      delete document.body.dataset.modalAberto;
    }

    return () => {
      delete document.body.dataset.modalAberto;
    };
  }, [aberto]);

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
              {normalizarCargo(cargo) === "ADMIN" ? (
                <p className={styles.semVinculo}>
                  Todos os projetos (acesso global)
                </p>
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