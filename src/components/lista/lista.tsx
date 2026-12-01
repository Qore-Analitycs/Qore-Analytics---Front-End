"use client";

import styles from "./lista.module.css";
import Item from "../item/item";
import { useUsuario } from "@/hooks/useUsuario";
import { useProjeto } from "@/hooks/useProjeto";
import { useEmpresa } from "@/hooks/useEmpresa";
import { useHistorico } from "@/hooks/useHistorico";

type ListaPageType =
  | "listaHistorico"
  | "projetos"
  | "usuarioPermissoes"
  | "empresas";

type ListaProps = {
  page?: ListaPageType;
};

export default function Lista({ page }: ListaProps) {
  const { u = [] } = useUsuario();
  const { projetos = [] } = useProjeto();
  const { empresas = [] } = useEmpresa();
  const { historico = [] } = useHistorico({
    carregarAutomaticamente: page === "listaHistorico",
  });

  if (!page) return null;

  return (
    <section className={styles.section}>
      <div className={styles.tabelaWrapper}>
        <table className={styles.tabelaLista}>
          {page === "listaHistorico" && (
            <>
              <thead>
                <tr>
                  <th>ID</th>
                  <th className={styles.thAlinhadoEsquerda}>Projeto</th>
                  <th>Case de Teste</th>
                  <th>Responsável</th>
                  <th>Data</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {historico.map((item) => (
                  <Item
                    key={item.execucaoId}
                    page="historicoTestes"
                    itemHistorico={item}
                  />
                ))}
              </tbody>
            </>
          )}

          {page === "projetos" && (
            <>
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
            </>
          )}

          {page === "usuarioPermissoes" && (
            <>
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
                  />
                ))}
              </tbody>
            </>
          )}

          {page === "empresas" && (
            <>
              <thead>
                <tr>
                  <th className={styles.thAlinhadoEsquerda}>Empresa</th>
                  <th className={styles.thAlinhadoEsquerda}>N Projeto</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {empresas.map((empresa) => (
                  <Item key={empresa.id} page="empresas" empresa={empresa} />
                ))}
              </tbody>
            </>
          )}
        </table>
      </div>
    </section>
  );
}
