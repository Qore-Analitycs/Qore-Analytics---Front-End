import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/router";
import { FileText, Trash2, Undo2 } from "lucide-react";
import type {
  AssinarExecucaoRequest,
  AssinarExecucaoResponse,
} from "@/@types/playwright";
import Botao from "@/components/botao/botao";
import {
  extrairMensagemErroPlaywright,
  PlaywrightService,
} from "@/services/playwrightService";
import { toastErro, toastSucesso } from "@/utils/toast";
import styles from "./ModalAssinatura.module.css";

export interface DadosAssinanteAssinatura {
  id?: string;
  nome: string;
  email?: string;
  cargo?: string;
  empresaId?: number;
  empresa?: string;
  assinandoComoTexto?: string;
}

export type PayloadAssinaturaDocumento = AssinarExecucaoRequest;

export interface ModalAssinaturaProps {
  isOpen: boolean;
  onClose: () => void;
  execucaoId?: number | null;
  tituloDocumento?: string;
  assinante?: DadosAssinanteAssinatura;
  redirecionarParaHistorico?: boolean;
  onConfirm?: (payload: PayloadAssinaturaDocumento) => void;
  onAssinado?: (avaliacao: AssinarExecucaoResponse) => void;
}

type PontoCanvas = {
  x: number;
  y: number;
};

type OpcaoParecer = {
  valor: number;
  rotulo: string;
};

const OPCOES_PARECER: OpcaoParecer[] = [
  { valor: 1, rotulo: "Aprovado" },
  { valor: 2, rotulo: "Reprovado" },
];

const LARGURA_CANVAS = 540;
const ALTURA_CANVAS = 122;

const inscreverNoop = () => () => {};
const obterSnapshotCliente = () => true;
const obterSnapshotServidor = () => false;

function formatarAssinante(assinante?: DadosAssinanteAssinatura): {
  nome: string;
  complemento: string;
} {
  const textoPronto = assinante?.assinandoComoTexto?.trim();
  if (textoPronto) {
    const semPrefixo = textoPronto.replace(/^Assinando como\s+/i, "").trim();
    const indice = semPrefixo.indexOf(" - ");
    if (indice > 0) {
      return {
        nome: semPrefixo.slice(0, indice).trim(),
        complemento: semPrefixo.slice(indice).trim(),
      };
    }
    return { nome: semPrefixo, complemento: "" };
  }

  const nome = assinante?.nome?.trim();
  if (!nome) {
    return {
      nome: "Avaliador autenticado",
      complemento: "",
    };
  }

  const detalhes = [
    assinante?.cargo?.trim(),
    assinante?.empresa?.trim(),
  ].filter(Boolean);

  return {
    nome,
    complemento: detalhes.length > 0 ? ` - ${detalhes.join(" - ")}` : "",
  };
}

function ModalAssinaturaConteudo({
  onClose,
  execucaoId,
  tituloDocumento,
  assinante,
  redirecionarParaHistorico = true,
  onConfirm,
  onAssinado,
}: Omit<ModalAssinaturaProps, "isOpen">) {
  const router = useRouter();

  const [decisaoParecer, setDecisaoParecer] = useState<number>(1);
  const [justificativaTecnica, setJustificativaTecnica] = useState<string>("");
  const [salvarAssinatura, setSalvarAssinatura] = useState<boolean>(false);
  const [termoAceito, setTermoAceito] = useState<boolean>(false);
  const [quantidadeTracos, setQuantidadeTracos] = useState<number>(0);
  const [erroAssinatura, setErroAssinatura] = useState<boolean>(false);
  const [erroTermo, setErroTermo] = useState<boolean>(false);
  const [mensagemErro, setMensagemErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState<boolean>(false);
  const [assinanteApi, setAssinanteApi] = useState<
    DadosAssinanteAssinatura | undefined
  >(undefined);
  const [carregandoAssinante, setCarregandoAssinante] = useState<boolean>(
    !assinante?.nome?.trim() && !assinante?.assinandoComoTexto?.trim()
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokesRef = useRef<PontoCanvas[][]>([]);
  const desenhandoRef = useRef<boolean>(false);

  const estaNoCliente = useSyncExternalStore(
    inscreverNoop,
    obterSnapshotCliente,
    obterSnapshotServidor
  );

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

  useEffect(() => {
    if (assinante?.assinandoComoTexto?.trim()) {
      return;
    }

    let ativo = true;

    const carregarPerfilAssinatura = async () => {
      try {
        const perfil = await PlaywrightService.obterMinhaAssinatura();
        if (!ativo) return;
        setAssinanteApi({
          id: perfil.usuarioId,
          nome: perfil.nome,
          email: perfil.email,
          cargo: perfil.cargo,
          empresaId: perfil.empresaId,
          empresa: perfil.empresa,
          assinandoComoTexto: perfil.assinandoComoTexto,
        });
      } catch {
        // Fallback silencioso para o assinante passado por prop ou texto padrão
      } finally {
        if (ativo) {
          setCarregandoAssinante(false);
        }
      }
    };

    void carregarPerfilAssinatura();

    return () => {
      ativo = false;
    };
  }, [assinante?.assinandoComoTexto]);

  const redesenharCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#2D3133";

    strokesRef.current.forEach((traco) => {
      if (traco.length === 0) return;

      ctx.beginPath();
      ctx.moveTo(traco[0].x, traco[0].y);

      if (traco.length === 1) {
        ctx.lineTo(traco[0].x + 0.01, traco[0].y + 0.01);
      } else {
        for (let i = 1; i < traco.length; i += 1) {
          ctx.lineTo(traco[i].x, traco[i].y);
        }
      }

      ctx.stroke();
    });
  }, []);

  const obterCoordenadas = (
    event: React.PointerEvent<HTMLCanvasElement>
  ): PontoCanvas => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) * canvas.width) / rect.width,
      y: ((event.clientY - rect.top) * canvas.height) / rect.height,
    };
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (enviando) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.setPointerCapture(event.pointerId);
    desenhandoRef.current = true;

    strokesRef.current.push([obterCoordenadas(event)]);
    setQuantidadeTracos(strokesRef.current.length);
    redesenharCanvas();

    if (erroAssinatura) setErroAssinatura(false);
    if (mensagemErro) setMensagemErro(null);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!desenhandoRef.current || enviando) return;
    const tracoAtual = strokesRef.current[strokesRef.current.length - 1];
    if (!tracoAtual) return;

    tracoAtual.push(obterCoordenadas(event));
    redesenharCanvas();
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!desenhandoRef.current) return;
    desenhandoRef.current = false;

    try {
      canvasRef.current?.releasePointerCapture(event.pointerId);
    } catch {
      // ignora caso a captura já tenha sido encerrada
    }
  };

  const handleDesfazer = () => {
    if (enviando || strokesRef.current.length === 0) return;
    strokesRef.current.pop();
    setQuantidadeTracos(strokesRef.current.length);
    redesenharCanvas();
  };

  const handleLimpar = () => {
    if (enviando) return;
    strokesRef.current = [];
    setQuantidadeTracos(0);
    redesenharCanvas();
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (enviando) return;

    if (
      typeof execucaoId !== "number" ||
      !Number.isInteger(execucaoId) ||
      execucaoId <= 0
    ) {
      setMensagemErro(
        "Execute o roteiro primeiro para obter o ID da execução antes de assinar."
      );
      return;
    }

    const assinaturaVazia =
      strokesRef.current.length === 0 || !canvasRef.current;
    const termoNaoAceito = !termoAceito;

    if (assinaturaVazia || termoNaoAceito) {
      setErroAssinatura(assinaturaVazia);
      setErroTermo(termoNaoAceito);

      if (assinaturaVazia && termoNaoAceito) {
        setMensagemErro(
          "Desenhe sua assinatura e aceite o termo de confirmação para assinar o documento."
        );
      } else if (assinaturaVazia) {
        setMensagemErro(
          "Desenhe sua assinatura no quadro antes de confirmar."
        );
      } else {
        setMensagemErro(
          "Marque o termo de confirmação para assinar o documento."
        );
      }
      return;
    }

    const assinaturaBase64 = canvasRef.current!.toDataURL("image/png");
    const payload: PayloadAssinaturaDocumento = {
      decisaoParecer,
      justificativaTecnica: justificativaTecnica.trim(),
      assinaturaBase64,
      salvarAssinatura,
      termoAceito: true,
    };

    setErroAssinatura(false);
    setErroTermo(false);
    setMensagemErro(null);
    setEnviando(true);

    try {
      const resposta = await PlaywrightService.assinarExecucao(
        execucaoId,
        payload
      );

      toastSucesso(
        `Documento da execução #${execucaoId} assinado com sucesso!`
      );
      onConfirm?.(payload);
      onAssinado?.(resposta);
      onClose();

      if (redirecionarParaHistorico) {
        await router.push("/historico");
      }
    } catch (error) {
      const mensagem = extrairMensagemErroPlaywright(
        error,
        "Não foi possível assinar o documento. Verifique sua conexão e tente novamente."
      );
      setMensagemErro(mensagem);
      toastErro(mensagem);
      setEnviando(false);
    }
  };

  if (!estaNoCliente) {
    return null;
  }

  const tituloCard =
    tituloDocumento?.trim() ||
    (execucaoId
      ? `Relatório de teste E2E #${execucaoId}`
      : "Relatório de teste E2E");

  const { nome: nomeAssinante, complemento: complementoAssinante } =
    formatarAssinante(assinanteApi ?? assinante);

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
        aria-labelledby="titulo-modal-assinatura"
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

          <span className={styles.eyebrow}>Assinatura</span>
          <h2 id="titulo-modal-assinatura" className={styles.titulo}>
            Assinar documento
          </h2>
        </header>

        <div className={styles.formulario}>
          <div className={styles.cardDocumento}>
            <div className={styles.iconeDocumento} aria-hidden="true">
              <FileText size={22} />
            </div>
            <div className={styles.infoDocumento}>
              <strong className={styles.tituloDocumento}>{tituloCard}</strong>
              <span className={styles.subtituloDocumento}>
                Documento a ser assinado
              </span>
            </div>
          </div>

          <form
            className={styles.formularioCampos}
            onSubmit={handleSubmit}
            noValidate
          >
            <p className={styles.assinandoComo}>
              {carregandoAssinante ? (
                "Carregando dados do assinante..."
              ) : (
                <>
                  Assinando como{" "}
                  <strong className={styles.nomeAssinante}>
                    {nomeAssinante}
                  </strong>
                  {complementoAssinante && (
                    <span>{complementoAssinante}</span>
                  )}
                </>
              )}
            </p>

            <div className={styles.secaoAssinatura}>
              <span className={styles.rotuloSecao}>Sua assinatura</span>

              <div
                className={`${styles.cardAssinatura} ${
                  erroAssinatura ? styles.cardComErro : ""
                }`.trim()}
              >
                <span className={styles.previewTitulo}>
                  Preview da assinatura
                </span>

                <div className={styles.canvasWrapper}>
                  <canvas
                    ref={canvasRef}
                    width={LARGURA_CANVAS}
                    height={ALTURA_CANVAS}
                    className={styles.canvas}
                    aria-label="Área para desenhar sua assinatura"
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                  />
                </div>

                <div className={styles.linhaPontilhada} aria-hidden="true" />

                <div className={styles.rodapeCanvas}>
                  <div className={styles.acoesCanvas}>
                    <button
                      type="button"
                      className={styles.botaoCanvas}
                      onClick={handleDesfazer}
                      disabled={enviando || quantidadeTracos === 0}
                    >
                      <Undo2 size={15} aria-hidden="true" />
                      <span>Desfazer</span>
                    </button>

                    <button
                      type="button"
                      className={styles.botaoCanvas}
                      onClick={handleLimpar}
                      disabled={enviando || quantidadeTracos === 0}
                    >
                      <Trash2 size={15} aria-hidden="true" />
                      <span>Limpar</span>
                    </button>
                  </div>

                  <label className={styles.checkboxSalvar}>
                    <input
                      type="checkbox"
                      checked={salvarAssinatura}
                      disabled={enviando}
                      onChange={(event) =>
                        setSalvarAssinatura(event.target.checked)
                      }
                    />
                    <span>Salvar Assinatura</span>
                  </label>
                </div>
              </div>

              <p className={styles.notaRegistro}>
                Desenhe com o mouse ou com o toque. A assinatura fica
                registrada neste documento com data e hora.
              </p>
            </div>

            <div className={styles.camposApi}>
              <div className={styles.campoGrupo}>
                <span className={styles.rotuloSecao}>Parecer</span>
                <div
                  className={styles.parecerGrid}
                  role="radiogroup"
                  aria-label="Parecer da assinatura"
                >
                  {OPCOES_PARECER.map((opcao) => {
                    const selecionado = decisaoParecer === opcao.valor;
                    const classeSelecionado =
                      opcao.valor === 1
                        ? styles.parecerAprovado
                        : styles.parecerReprovado;

                    return (
                      <button
                        key={opcao.valor}
                        type="button"
                        role="radio"
                        aria-checked={selecionado}
                        disabled={enviando}
                        className={`${styles.botaoParecer} ${
                          selecionado ? classeSelecionado : ""
                        }`.trim()}
                        onClick={() => setDecisaoParecer(opcao.valor)}
                      >
                        {opcao.rotulo}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className={styles.campoGrupo}>
                <label
                  htmlFor="modal-assinatura-justificativa"
                  className={styles.rotuloSecao}
                >
                  Justificativa técnica
                </label>
                <textarea
                  id="modal-assinatura-justificativa"
                  rows={2}
                  className={styles.textarea}
                  placeholder="Descreva observações técnicas sobre o parecer..."
                  value={justificativaTecnica}
                  disabled={enviando}
                  onChange={(event) =>
                    setJustificativaTecnica(event.target.value)
                  }
                />
              </div>
            </div>

            <label
              className={`${styles.cardTermo} ${
                erroTermo ? styles.cardComErro : ""
              }`.trim()}
            >
              <input
                type="checkbox"
                checked={termoAceito}
                disabled={enviando}
                onChange={(event) => {
                  setTermoAceito(event.target.checked);
                  if (erroTermo) setErroTermo(false);
                  if (mensagemErro) setMensagemErro(null);
                }}
              />
              <span className={styles.textoTermo}>
                Confirmo que li e concordo com o conteúdo deste documento. A
                assinatura tem validade como registro interno de aprovação.
              </span>
            </label>

            {mensagemErro && (
              <p className={styles.feedbackErro} role="alert">
                {mensagemErro}
              </p>
            )}

            <div className={styles.acoes}>
              <Botao
                type="button"
                texto="Cancelar"
                variante="cancelar"
                tamanho="compacto"
                disabled={enviando}
                onPress={handleFechar}
              />
              <Botao
                type="submit"
                texto={
                  enviando ? "Assinando documento..." : "Assinar documento"
                }
                variante="laranja"
                tamanho="compacto"
                disabled={enviando}
              />
            </div>
          </form>
        </div>
      </section>
    </div>,
    document.body
  );
}

export default function ModalAssinatura({
  isOpen,
  ...props
}: ModalAssinaturaProps) {
  if (!isOpen) {
    return null;
  }

  return <ModalAssinaturaConteudo {...props} />;
}
