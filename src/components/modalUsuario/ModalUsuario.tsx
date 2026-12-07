import { useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import styles from "./ModalUsuario.module.css";
import Botao from "../botao/botao";
import Input from "../input/input";
import {
  faDiagramProject,
  faEnvelope,
  faLock,
  faUser,
} from "@fortawesome/free-solid-svg-icons";
import SelecoesCargos from "../selecaoCargo/selecoesCargo";
import { useUsuario } from "@/hooks/useUsuario";
import { toastErro } from "@/utils/toast";
import { CriarUsuario } from "@/@types/usuario";
import Select from "../select/select";
import { useProjeto } from "@/hooks/useProjeto";
import { useScrollLockModal } from "@/hooks/useScrollLockModal";
import { normalizarCargo } from "@/services/permissoes";

interface ModalUsuarioProps {
  aberto: boolean;
  onFechar: () => void;
  onUsuarioCriado?: () => void;
}

export default function ModalUsuario({
  aberto,
  onFechar,
  onUsuarioCriado,
}: ModalUsuarioProps) {
  const { cadastrarU } = useUsuario({ carregarAutomaticamente: false });
  const { projetos, carregandoProjetos } = useProjeto();

  const [nomeUsuario, setNomeUsuario] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [senha, setSenha] = useState<string>("");
  const [cargoSelecionado, setCargoSelecionado] = useState<number>();
  const [enviando, setEnviando] = useState<boolean>(false);
  const [projetoSelecionado, setProjetoSelecionado] = useState<number>();

  const ehAdmin =
    cargoSelecionado !== undefined &&
    normalizarCargo(String(cargoSelecionado)) === "ADMIN";

  useScrollLockModal(aberto);

  useEffect(() => {
    if (!aberto) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !enviando) {
        onFechar();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [aberto, enviando, onFechar]);

  if (!aberto || typeof document === "undefined") {
    return null;
  }

  async function handleSalvar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (enviando) return;

    if (
      !nomeUsuario.trim() ||
      !email.trim() ||
      (!ehAdmin && projetoSelecionado === undefined) ||
      !senha.trim() ||
      !cargoSelecionado
    ) {
      toastErro("Atenção, preencha todos os campos");
      return;
    }

    if (senha.trim().length < 8) {
      toastErro("A senha deve ter no mínimo 8 caracteres");
      return;
    }

    const novoU: CriarUsuario = {
      nome: nomeUsuario.trim(),
      email: email.trim(),
      ...(ehAdmin ? {} : { projeto: projetoSelecionado }),
      senha,
      perfilId: cargoSelecionado,
    };

    setEnviando(true);
    try {
      const sucesso = await cadastrarU(novoU);

      if (sucesso) {
        setNomeUsuario("");
        setEmail("");
        setProjetoSelecionado(undefined);
        setCargoSelecionado(undefined);
        setSenha("");
        onUsuarioCriado?.();
        onFechar();
      }
    } finally {
      setEnviando(false);
    }
  }

  return createPortal(
    <div
      className={styles.fundo}
      onClick={(event) => {
        if (event.target === event.currentTarget && !enviando) {
          onFechar();
        }
      }}
    >
      <section
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-modal"
      >
        <header className={styles.cabecalho}>
          <button
            type="button"
            className={styles.fechar}
            onClick={onFechar}
            disabled={enviando}
            aria-label="Fechar modal"
          >
            ×
          </button>

          <h2 id="titulo-modal">Crie uma conta corporativa</h2>
        </header>

        <form
          className={styles.formulario}
          onSubmit={handleSalvar}
          autoComplete="off"
        >
          <Input
            id="nome-usuario"
            name="cadastro-usuario-nome"
            label="Nome"
            icone={faUser}
            placeholder="Nome completo"
            autoComplete="off"
            evitarAutofill
            value={nomeUsuario}
            onChange={(event) => setNomeUsuario(event.target.value)}
            disabled={enviando}
          />

          <Input
            id="email-usuario"
            name="cadastro-usuario-email"
            icone={faEnvelope}
            label="Email"
            placeholder="email@email.com"
            autoComplete="off"
            evitarAutofill
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={enviando}
          />

          <div className={styles.campoProjeto}>
            <Select
              id="projeto-usuario"
              label="Projeto"
              placeholder={
                ehAdmin
                  ? "Todos os projetos (acesso global)"
                  : carregandoProjetos
                    ? "Carregando projetos..."
                    : "Selecione um projeto"
              }
              icone={faDiagramProject}
              opcoes={projetos.map((item) => ({
                valor: String(item.id),
                texto: item.nome,
              }))}
              value={
                !ehAdmin && projetoSelecionado !== undefined
                  ? String(projetoSelecionado)
                  : ""
              }
              onChange={(valor) => {
                setProjetoSelecionado(valor !== "" ? Number(valor) : undefined);
              }}
              disabled={enviando || carregandoProjetos || ehAdmin}
            />
            {ehAdmin && (
              <p className={styles.avisoProjetoAdmin}>
                Usuários Admin têm acesso a todos os projetos e não precisam de vínculo.
              </p>
            )}
          </div>

          <SelecoesCargos
            cargoSelecionado={cargoSelecionado ? String(cargoSelecionado) : ""}
            onSelect={(id) => {
              const cargoId = Number(id);
              setCargoSelecionado(cargoId);
              if (normalizarCargo(id) === "ADMIN") {
                setProjetoSelecionado(undefined);
              }
            }}
          />

          <Input
            id="senha-usuario"
            name="cadastro-usuario-senha"
            icone={faLock}
            label="Senha"
            placeholder="Digite sua senha"
            type="password"
            autoComplete="new-password"
            evitarAutofill
            value={senha}
            onChange={(event) => setSenha(event.target.value)}
            disabled={enviando}
          />

          <div className={styles.acoes}>
            <Botao
              type="button"
              onClick={onFechar}
              texto="Cancelar"
              variante="cancelar"
              disabled={enviando}
            />
            <Botao
              texto={enviando ? "Criando..." : "Criar novo usuário"}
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