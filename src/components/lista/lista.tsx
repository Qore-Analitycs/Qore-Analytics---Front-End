import { useUsuario } from "@/hooks/useUsuario";
import styles from "./lista.module.css";
import { Usuario } from "@/@types/usuario";
import Item from "../item/item";
import { ProjetoService } from "@/services/projetoService";
import { useProjeto } from "@/hooks/useProjeto";
import { useEffect } from "react";
import { useEmpresa } from "@/hooks/useEmpresa";

type ListaProps = {
  page?: string;
};

export default function Lista({ page }: ListaProps) {
  const { u } = useUsuario();
  const { projetos } = useProjeto();
  const { empresas } = useEmpresa();

  const mapaProjetos = new Map(projetos.map((item) => [item.id, item.nome]));

  const resolverNomeProjetoUsuario = (usuario: Usuario): string | undefined => {
    if (usuario.projetoNome?.trim()) return usuario.projetoNome.trim();

    if (
      usuario.projeto &&
      typeof usuario.projeto === "object" &&
      "nome" in usuario.projeto
    ) {
      return usuario.projeto.nome?.trim() || undefined;
    }

    if (typeof usuario.projeto === "string" && usuario.projeto.trim()) {
      const idNumerico = Number(usuario.projeto);
      return Number.isInteger(idNumerico) && idNumerico > 0
        ? mapaProjetos.get(idNumerico)
        : usuario.projeto.trim();
    }

    const idProjeto =
      typeof usuario.projeto === "number"
        ? usuario.projeto
        : typeof usuario.projetoId === "number"
        ? usuario.projetoId
        : undefined;

    return idProjeto !== undefined ? mapaProjetos.get(idProjeto) : undefined;
  };

  return (
    <>
      {page === "listaHistorico" && (
        <section className={styles.section}>
          <div className={styles.tabelaWrapper}>
            <table className={styles.tabelaLista}>
              <thead>
                <tr>
                  <th>ID</th>
                  <th className={styles.thAlinhadoEsquerda}>Case de Teste</th>
                  <th>Tipo</th>
                  <th>Responsável</th>
                  <th>Data</th>
                  <th>Status</th>
                </tr>
              </thead>

              {/* <tbody>
                {itensHistorico.map((item) => (
                  <Item
                    key={item.id}
                    page="listaHistorico"
                    itemHistorico={item}
                  />
                ))}
              </tbody> */}
            </table>
          </div>
        </section>
      )}

      {page === "projetos" && (
        <section className={styles.section}>
          <div className={styles.tabelaWrapper}>
            <table className={styles.tabelaLista}>
              <thead>
                <tr>
                  <th className={styles.thAlinhadoEsquerda}>Projeto</th>
                  <th className={styles.thAlinhadoEsquerda}>Empresa</th>
                  <th>N Usuarios</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {projetos.map((projeto) => (
                  <Item key={projeto.id} page="projetos" projeto={projeto} />
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {page === "usuarioPermissoes" && (
        <section className={styles.section}>
          <div className={styles.tabelaWrapper}>
            <table className={styles.tabelaLista}>
              <thead>
                <tr>
                  <th className={styles.thAlinhadoEsquerda}>Usuário</th>
                  <th className={styles.thAlinhadoEsquerda}>Cargo</th>
                  <th>Projeto</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {u.map((usuario) => (
                  <Item
                    key={usuario.id}
                    page="usuarioPermissoes"
                    usuario={usuario}
                    nomeProjeto={resolverNomeProjetoUsuario(usuario)}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {page === "empresas" && (
        <section className={styles.section}>
          <div className={styles.tabelaWrapper}>
            <table className={styles.tabelaLista}>
              <thead>
                <tr>
                  <th className={styles.thAlinhadoEsquerda}>Empresa</th>
                  <th className={styles.thAlinhadoEsquerda}>N Projeto</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
               {empresas.map((empresa) => (
                  <Item
                    key={empresa.id}
                    page="empresas"
                    empresa={empresa}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
