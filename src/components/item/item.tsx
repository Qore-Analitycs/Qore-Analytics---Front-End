import styles from "./item.module.css";
import {Usuario} from "@/@types/usuario";
import {Projeto} from "@/@types/projeto";
import {Empresa} from "@/@types/empresa";
import {IExecucaoData} from "@/@types/execucao";
import {router} from "next/client";

type ItemProps = {
    page?: string;
    usuario?: Usuario;
    projeto?: Projeto;
    empresa?: Empresa;
    itemHistorico?: IExecucaoData;
    onClick?: () => void;
};

const formatarCargo = (cargo: unknown): string => {
    if (!cargo) return "Não informado";
    if (typeof cargo === "object" && "nome" in cargo) {
        return String((cargo as { nome?: string }).nome || "Não informado");
    }
    return String(cargo);
};

const Item = ({page, usuario, projeto, empresa, itemHistorico, onClick}: ItemProps) => {
    return (
        <>
            {page === "historicoTestes" && itemHistorico && (
                <tr onClick={event => {
                    router.push(`/DetalhesTeste/${itemHistorico.execucaoId}`);
                }} className={styles.trCard}>
                    <td className={styles.celulaUsuario}>
                        <div className={styles.infoUsuario}>
                <span className={styles.nomeUsuario}>
                    {itemHistorico.execucaoId}
                </span>
                        </div>
                    </td>


                    <td className={styles.celulaEmpresa}>
                        {itemHistorico.projetoNome}
                    </td>

                    <td className={styles.celulaCargo}>
                        {formatarCargo(itemHistorico.tituloTeste)}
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
                    <td className={styles.celulaEmpresa}>{usuario.projeto ?? "—"}</td>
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
                    <td className={styles.celulaNUsuarios}>
                        {empresa.totalProjetos}
                    </td>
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