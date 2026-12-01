import { useRouter } from "next/router";
import styles from "./item.module.css";
import type { Usuario } from "@/@types/usuario";
import type { Projeto } from "@/@types/projeto";
import type { Empresa } from "@/@types/empresa";
import type { IExecucaoData } from "@/@types/execucao";
import type { HistoricoExecucao } from "@/@types/historico";
import { resolverStatusHistorico } from "@/services/historicoService";

type ItemProps = {
  page?: string;
  usuario?: Usuario;
  projeto?: Projeto;
  empresa?: Empresa;
  itemHistorico?: HistoricoExecucao | IExecucaoData;
  onClick?: () => void;
};

const MAPA_CLASSES_STATUS: Record<string, string> = {
  Sucesso: styles.badgeSucesso,
  Falha: styles.badgeFalha,
  "Em execução": styles.badgeEmExecucao,
};

const formatarCargo = (cargo: unknown): string => {
  if (!cargo) return "Não informado";
  if (typeof cargo === "object" && "nome" in cargo) {
    return String((cargo as { nome?: string }).nome || "Não informado");
  }
  return String(cargo);
};

const formatarProjetoUsuario = (usuario: Usuario): string => {
  if (usuario.projetoNome?.trim()) return usuario.projetoNome.trim();

  if (
    usuario.projeto &&
    typeof usuario.projeto === "object" &&
    "nome" in usuario.projeto
  ) {
    return usuario.projeto.nome?.trim() || "—";
  }

  if (typeof usuario.projeto === "string" && usuario.projeto.trim()) {
    return usuario.projeto.trim();
  }

  if (typeof usuario.projeto === "number") {
    return `#${usuario.projeto}`;
  }

  if (typeof usuario.projetoId === "number") {
    return `#${usuario.projetoId}`;
  }

  return "—";
};

const Item = ({ page, usuario, projeto, empresa, itemHistorico }: ItemProps) => {
  const router = useRouter();

  const idExecucao =
    itemHistorico?.execucaoId !== undefined && itemHistorico?.execucaoId !== null
      ? String(itemHistorico.execucaoId).trim()
      : "";
  const podeNavegar = page === "historicoTestes" && idExecucao.length > 0;

  const categoriaStatus = itemHistorico
    ? resolverStatusHistorico(
        itemHistorico.statusTeste,
        itemHistorico.statusBadge
      )
    : "Em execução";
  const classeBadgeHistorico =
    MAPA_CLASSES_STATUS[categoriaStatus] || styles.badgeEmExecucao;

  const navegarDetalhe = () => {
    if (!podeNavegar) return;
    void router.push(`/DetalhesTeste/${encodeURIComponent(idExecucao)}`);
  };

  return (
    <>
      {page === "historicoTestes" && itemHistorico && (
        <tr
          onClick={podeNavegar ? navegarDetalhe : undefined}
          onKeyDown={
            podeNavegar
              ? (event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    navegarDetalhe();
                  }
                }
              : undefined
          }
          tabIndex={podeNavegar ? 0 : undefined}
          className={`${styles.trCard} ${
            podeNavegar ? styles.trCardClicavel : ""
          }`}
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
        </tr>
      )}

      {page === "usuarioPermissoes" && usuario && (
        <tr className={styles.trCard}>
          <td className={styles.celulaUsuario}>
            <div className={styles.infoUsuario}>
              <span className={styles.nomeUsuario}>{usuario.nome}</span>
              {usuario.email && (
                <span className={styles.emailUsuario}>{usuario.email}</span>
              )}
            </div>
          </td>
          <td className={styles.celulaCargo}>{formatarCargo(usuario.cargo)}</td>
          <td className={styles.celulaProjetoUsuario}>
            {formatarProjetoUsuario(usuario)}
          </td>
          <td>
            <span
              className={`${styles.badgeStatus} ${
                usuario.ativo ? styles.badgeSucesso : styles.badgeInativo
              }`}
            >
              {usuario.ativo ? "Ativo" : "Inativo"}
            </span>
          </td>
        </tr>
      )}

      {page === "projetos" && projeto && (
        <tr className={styles.trCard}>
          <td className={styles.celulaProjeto}>{projeto.nome}</td>
          <td className={styles.celulaEmpresaTexto}>{projeto.empresa}</td>
          <td className={styles.celulaNUsuarios}>
            {projeto.totalUsuarios ?? projeto.usuarios?.length ?? 0}
          </td>
          <td>
            <span
              className={`${styles.badgeStatus} ${
                projeto.ativo ? styles.badgeSucesso : styles.badgeInativo
              }`}
            >
              {projeto.status || (projeto.ativo ? "Ativo" : "Inativo")}
            </span>
          </td>
        </tr>
      )}

      {page === "empresas" && empresa && (
        <tr className={styles.trCard}>
          <td className={styles.celulaProjeto}>{empresa.nome}</td>
          <td className={styles.celulaNUsuarios}>{empresa.totalProjetos}</td>
          <td>
            <span
              className={`${styles.badgeStatus} ${
                empresa ? styles.badgeSucesso : styles.badgeInativo
              }`}
            >
              {empresa.status || (empresa.status ? "Ativo" : "Inativo")}
            </span>
          </td>
        </tr>
      )}
    </>
  );
};

export default Item;
