import { useState, type MouseEvent } from "react";
import { useRouter } from "next/router";
import { Download } from "lucide-react";
import styles from "./item.module.css";
import type { Usuario } from "@/@types/usuario";
import type { Projeto } from "@/@types/projeto";
import type { Empresa } from "@/@types/empresa";
import type { IExecucaoData } from "@/@types/execucao";
import type { HistoricoExecucao } from "@/@types/historico";
import { empresaEstaAtiva } from "@/services/empresa";
import {
  resolverStatusHistorico,
  type CategoriaStatusHistorico,
} from "@/services/historicoService";
import {
  extrairMensagemErroPlaywright,
  PlaywrightService,
} from "@/services/playwrightService";
import { toastErro, toastSucesso } from "@/utils/toast";

type PageType =
  | "historicoTestes"
  | "usuarioPermissoes"
  | "projetos"
  | "empresas";

type ItemProps = {
  page?: PageType | string;
  usuario?: Usuario;
  projeto?: Projeto;
  empresa?: Empresa;
  itemHistorico?: HistoricoExecucao | IExecucaoData;
  onClick?: () => void;
};

const MAPA_CLASSES_STATUS: Record<CategoriaStatusHistorico, string> = {
  Sucesso: styles.badgeSucesso,
  Falha: styles.badgeFalha,
  "Em execução": styles.badgeEmExecucao,
};

const formatarCampoTexto = (
  valor: unknown,
  fallback = "Não informado"
): string => {
  if (!valor) return fallback;

  if (Array.isArray(valor)) {
    const nomes = valor
      .map((item) =>
        typeof item === "object" && item && "nome" in item
          ? (item as { nome?: string }).nome
          : String(item)
      )
      .filter(Boolean);
    return nomes.length > 0 ? nomes.join(", ") : fallback;
  }

  if (typeof valor === "object" && "nome" in valor) {
    return String((valor as { nome?: string }).nome || fallback);
  }

  return String(valor);
};

const formatarProjetoUsuario = (usuario: Usuario): string => {
  if (usuario.projeto !== undefined && usuario.projeto !== null) {
    if (typeof usuario.projeto === "number") {
      return `#${usuario.projeto}`;
    }

    const textoProjeto = formatarCampoTexto(usuario.projeto, "").trim();
    if (textoProjeto) return textoProjeto;
  }

  if (typeof usuario.projetoId === "number") {
    return `#${usuario.projetoId}`;
  }

  return "—";
};

const Item = ({
  page,
  usuario,
  projeto,
  empresa,
  itemHistorico,
  onClick,
}: ItemProps) => {
  const router = useRouter();
  const [baixandoRelatorio, setBaixandoRelatorio] = useState(false);

  if (page === "historicoTestes" && itemHistorico) {
    const idExecucao =
      itemHistorico.execucaoId !== undefined &&
        itemHistorico.execucaoId !== null
        ? String(itemHistorico.execucaoId).trim()
        : "";
    const idExecucaoNumerico = Number(idExecucao);
    const podeBaixarRelatorio =
      Number.isInteger(idExecucaoNumerico) && idExecucaoNumerico > 0;
    const podeNavegar = idExecucao.length > 0;

    const categoriaStatus = resolverStatusHistorico(
      itemHistorico.statusTeste,
      itemHistorico.statusBadge
    );
    const classeBadgeHistorico =
      MAPA_CLASSES_STATUS[categoriaStatus] || styles.badgeEmExecucao;

    const avaliacaoDod = itemHistorico.avaliacaoDod ?? null;
    const assinaturaImagem =
      avaliacaoDod?.assinaturaBase64 || itemHistorico.assinaturaQaBase64 || null;
    const nomeAssinante =
      avaliacaoDod?.avaliadoPor?.assinandoComoTexto ||
      avaliacaoDod?.avaliadoPor?.nome ||
      "";
    const decisaoDod =
      avaliacaoDod?.decisao || itemHistorico.statusDod || "PENDENTE";
    const estaAssinado = Boolean(
      avaliacaoDod ||
        assinaturaImagem ||
        /^(aprovado_por_qa|reprovado_por_qa)$/i.test(decisaoDod.trim())
    );
    const ehReprovadoDod = /reprovado/i.test(decisaoDod);

    const navegarDetalhe = () => {
      onClick?.();
      if (!podeNavegar) return;
      void router.push(`/DetalhesTeste/${encodeURIComponent(idExecucao)}`);
    };

    const handleBaixarRelatorio = async (
      event: MouseEvent<HTMLButtonElement>
    ) => {
      event.stopPropagation();
      if (!podeBaixarRelatorio || baixandoRelatorio) return;

      setBaixandoRelatorio(true);
      try {
        const blob = await PlaywrightService.exportarRelatorioHtml(
          idExecucaoNumerico,
          true
        );
        const urlBlob = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = urlBlob;
        link.download = `relatorio-execucao-${idExecucaoNumerico}.html`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(urlBlob);
        toastSucesso(`Relatório da execução #${idExecucaoNumerico} baixado!`);
      } catch (error) {
        toastErro(
          extrairMensagemErroPlaywright(
            error,
            "Não foi possível baixar o relatório desta execução."
          )
        );
      } finally {
        setBaixandoRelatorio(false);
      }
    };

    return (
      <tr
        onClick={podeNavegar || onClick ? navegarDetalhe : undefined}
        onKeyDown={
          podeNavegar
            ? (event) => {
              if (event.target !== event.currentTarget) return;
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                navegarDetalhe();
              }
            }
            : undefined
        }
        tabIndex={podeNavegar ? 0 : undefined}
        className={`${styles.trCard} ${podeNavegar ? styles.trCardClicavel : ""
          }`.trim()}
      >
        <td className={styles.celulaId}>
          {idExecucao ? `#${idExecucao}` : "-"}
        </td>

        <td className={styles.celulaEmpresaTexto}>
          {itemHistorico.projetoNome || "—"}
        </td>

        <td className={styles.celulaCasoTeste}>
          {itemHistorico.tituloTeste || "Teste sem título"}
        </td>

        <td className={styles.celulaResponsavel}>
          {itemHistorico.executadoPorResumo ||
            itemHistorico.executadoPorNome ||
            "Não informado"}
        </td>

        <td className={styles.celulaData}>
          {itemHistorico.dataExecucao || "—"}
        </td>

        <td>
          <span className={`${styles.badgeStatus} ${classeBadgeHistorico}`}>
            {itemHistorico.statusTeste || categoriaStatus}
          </span>
        </td>

        <td className={styles.celulaAssinatura}>
          {estaAssinado ? (
            <div
              className={styles.assinaturaResumo}
              title={
                avaliacaoDod?.assinadoEmFormatado
                  ? `${nomeAssinante} • ${avaliacaoDod.assinadoEmFormatado}`
                  : nomeAssinante || decisaoDod
              }
            >
              {assinaturaImagem && (
                <img
                  src={assinaturaImagem}
                  alt={`Assinatura de ${nomeAssinante || "QA"}`}
                  className={styles.assinaturaMiniatura}
                />
              )}
              <div className={styles.assinaturaTextos}>
                <span className={styles.assinanteNome}>
                  {nomeAssinante || "Assinado"}
                </span>
                <span
                  className={`${styles.badgeAssinatura} ${
                    ehReprovadoDod
                      ? styles.badgeAssinaturaReprovada
                      : styles.badgeAssinaturaAprovada
                  }`}
                >
                  {ehReprovadoDod ? "Reprovado QA" : "Aprovado QA"}
                </span>
              </div>
            </div>
          ) : (
            <span className={`${styles.badgeStatus} ${styles.badgeEmExecucao}`}>
              Pendente
            </span>
          )}
        </td>

        <td
          className={styles.celulaRelatorio}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            className={styles.btnBaixarRelatorio}
            disabled={!podeBaixarRelatorio || baixandoRelatorio}
            onClick={(e) => void handleBaixarRelatorio(e)}
            title={
              podeBaixarRelatorio
                ? `Baixar relatório HTML da execução #${idExecucao}`
                : "Relatório indisponível"
            }
          >
            <Download size={14} aria-hidden="true" />
            <span>{baixandoRelatorio ? "Baixando..." : "Relatório"}</span>
          </button>
        </td>
      </tr>
    );
  }

  if (page === "usuarioPermissoes" && usuario) {
    return (
      <tr onClick={onClick} className={styles.trCard}>
        <td className={styles.celulaUsuario}>
          <div className={styles.infoUsuario}>
            <span className={styles.nomeUsuario}>{usuario.nome}</span>
            {usuario.email && (
              <span className={styles.emailUsuario}>{usuario.email}</span>
            )}
          </div>
        </td>
        <td className={styles.celulaCargo}>
          {formatarCampoTexto(usuario.cargo)}
        </td>
        <td className={styles.celulaProjetoUsuario}>
          {formatarProjetoUsuario(usuario)}
        </td>
        <td>
          <span
            className={`${styles.badgeStatus} ${usuario.ativo ? styles.badgeSucesso : styles.badgeInativo
              }`}
          >
            {usuario.ativo ? "Ativo" : "Inativo"}
          </span>
        </td>
      </tr>
    );
  }

  if (page === "projetos" && projeto) {
    const isAtivo = Boolean(projeto.ativo);

    return (
      <tr onClick={onClick} className={styles.trCard}>
        <td className={styles.celulaProjeto}>{projeto.nome}</td>
        <td className={styles.celulaEmpresaTexto}>
          {formatarCampoTexto(projeto.empresa, "—")}
        </td>
        <td className={styles.celulaNUsuarios}>
          {projeto.totalUsuarios ?? projeto.usuarios?.length ?? 0}
        </td>
        <td>
          <span
            className={`${styles.badgeStatus} ${isAtivo ? styles.badgeSucesso : styles.badgeInativo
              }`}
          >
            {projeto.status || (isAtivo ? "Ativo" : "Inativo")}
          </span>
        </td>
      </tr>
    );
  }

  if (page === "empresas" && empresa) {
    const isAtivo = empresaEstaAtiva(empresa);

    return (
      <tr onClick={onClick} className={styles.trCard}>
        <td className={styles.celulaProjeto}>{empresa.nome}</td>
        <td className={styles.celulaNUsuarios}>{empresa.totalProjetos ?? 0}</td>
        <td>
          <span
            className={`${styles.badgeStatus} ${isAtivo ? styles.badgeSucesso : styles.badgeInativo
              }`}
          >
            {isAtivo ? "Ativo" : "Inativo"}
          </span>
        </td>
      </tr>
    );
  }

  return null;
};

export default Item;
