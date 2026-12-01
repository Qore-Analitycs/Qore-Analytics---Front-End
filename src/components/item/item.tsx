"use client";

import { useRouter } from "next/navigation";
import styles from "./item.module.css";
import { Usuario } from "@/@types/usuario";
import { Projeto } from "@/@types/projeto";
import { Empresa } from "@/@types/empresa";
import { HistoricoExecucao } from "@/@types/historico";
import { empresaEstaAtiva } from "@/services/empresa";

type PageType =
  | "historicoTestes"
  | "usuarioPermissoes"
  | "projetos"
  | "empresas";

type ItemProps = {
  page?: PageType;
  usuario?: Usuario;
  projeto?: Projeto;
  empresa?: Empresa;
  itemHistorico?: HistoricoExecucao;
  onClick?: () => void;
};

const formatarCampoTexto = (
  valor: unknown,
  fallback = "Não informado",
): string => {
  if (!valor) return fallback;
  if (Array.isArray(valor)) {
    const nomes = valor
      .map((v) =>
        typeof v === "object" && v && "nome" in v
          ? (v as { nome?: string }).nome
          : String(v),
      )
      .filter(Boolean);
    return nomes.length > 0 ? nomes.join(", ") : fallback;
  }
  if (typeof valor === "object" && "nome" in valor) {
    return String((valor as { nome?: string }).nome || fallback);
  }
  return String(valor);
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

  if (page === "historicoTestes" && itemHistorico) {
    return (
      <tr
        onClick={() => {
          onClick?.();
          router.push(`/DetalhesTeste/${itemHistorico.execucaoId}`);
        }}
        className={styles.trCard}
      >
        <td className={styles.celulaUsuario}>
          <div className={styles.infoUsuario}>
            <span className={styles.nomeUsuario}>
              {itemHistorico.execucaoId}
            </span>
          </div>
        </td>
        <td className={styles.celulaEmpresa}>{itemHistorico.projetoNome}</td>
        <td className={styles.celulaCargo}>
          {formatarCampoTexto(itemHistorico.tituloTeste)}
        </td>
        <td>
          <span className={styles.badgeStatus}>
            {itemHistorico.executadoPorNome}
          </span>
        </td>
        <td>
          <span className={styles.badgeStatus}>
            {itemHistorico.dataExecucao}
          </span>
        </td>
        <td>
          <span className={styles.badgeStatus}>
            {itemHistorico.statusTeste}
          </span>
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
        <td className={styles.celulaEmpresa}>
          {formatarCampoTexto(usuario.projeto, "—")}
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
            className={`${styles.badgeStatus} ${
              isAtivo ? styles.badgeSucesso : styles.badgeInativo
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
            className={`${styles.badgeStatus} ${
              isAtivo ? styles.badgeSucesso : styles.badgeInativo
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