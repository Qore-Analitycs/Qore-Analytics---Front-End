import { useUsuario } from "@/hooks/useUsuario";
import styles from "./lista.module.css";
import Item from "../item/item";
import { useProjeto } from "@/hooks/useProjeto";
import { useEmpresa } from "@/hooks/useEmpresa";
import { useHistorico } from "@/hooks/useHistorico";

type ListaProps = {
  page?: string;
};

export default function Lista({ page }: ListaProps) {
  const { u } = useUsuario();
  const { projetos } = useProjeto();
  const { empresas } = useEmpresa();
  const { testes, carregando, erro } = useHistorico({
    carregarAutomaticamente: page === "listaHistorico",
  });

  return (
    <>
      {page === "listaHistorico" && (
        <section className={styles.section}>
          <div className={styles.tabelaWrapper}>
            <table className={styles.tabelaLista}>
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
                {carregando && testes.length === 0 ? (
                  <tr className={styles.linhaEstado}>
                    <td colSpan={6} className={styles.celulaEstado}>
                      Carregando histórico de testes...
                    </td>
                  </tr>
                ) : testes.length === 0 ? (
                  <tr className={styles.linhaEstado}>
                    <td colSpan={6} className={styles.celulaEstado}>
                      {erro ??
                        "Nenhuma execução encontrada para os filtros aplicados."}
                    </td>
                  </tr>
                ) : (
                  testes.map((item) => (
                    <Item
                      key={String(item.execucaoId)}
                      page="historicoTestes"
                      itemHistorico={item}
                    />
                  ))
                )}
              </tbody>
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
