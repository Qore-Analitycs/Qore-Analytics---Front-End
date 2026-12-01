import styles from "./lista.module.css";
import { Usuario } from "@/@types/usuario";
import Item from "../item/item";
import { useProjeto } from "@/hooks/useProjeto";
import { useEmpresa } from "@/hooks/useEmpresa";

type ListaProps = {
  page?: string;
  usuarios?: Usuario[];
  carregando?: boolean;
  pagina?: number;
  totalPaginas?: number;
  onMudarPagina?: (novaPagina: number) => void;
};

function gerarPaginas(
  paginaAtual: number,
  totalPaginas: number,
): (number | "...")[] {
  if (totalPaginas <= 7) {
    return Array.from({ length: totalPaginas }, (_, i) => i + 1);
  }

  if (paginaAtual <= 3) {
    return [1, 2, 3, 4, "...", totalPaginas];
  }

  if (paginaAtual >= totalPaginas - 2) {
    return [
      1,
      "...",
      totalPaginas - 3,
      totalPaginas - 2,
      totalPaginas - 1,
      totalPaginas,
    ];
  }

  return [
    1,
    "...",
    paginaAtual - 1,
    paginaAtual,
    paginaAtual + 1,
    "...",
    totalPaginas,
  ];
}

export default function Lista({
  page,
  usuarios = [],
  carregando = false,
  pagina = 1,
  totalPaginas = 1,
  onMudarPagina,
}: ListaProps) {
  const { projetos, carregandoProjetos } = useProjeto();
  const { empresas, carregando: carregandoEmpresas } = useEmpresa();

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
                {carregandoProjetos ? (
                  <tr>
                    <td
                      colSpan={4}
                      style={{ textAlign: "center", padding: "1rem" }}
                    >
                      Carregando projetos...
                    </td>
                  </tr>
                ) : projetos.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      style={{ textAlign: "center", padding: "1rem" }}
                    >
                      Nenhum projeto encontrado.
                    </td>
                  </tr>
                ) : (
                  projetos.map((projeto) => (
                    <Item key={projeto.id} page="projetos" projeto={projeto} />
                  ))
                )}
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
                {carregando ? (
                  <tr>
                    <td
                      colSpan={4}
                      style={{ textAlign: "center", padding: "1rem" }}
                    >
                      Carregando usuários...
                    </td>
                  </tr>
                ) : usuarios.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      style={{ textAlign: "center", padding: "1rem" }}
                    >
                      Nenhum usuário encontrado.
                    </td>
                  </tr>
                ) : (
                  usuarios.map((usuario) => (
                    <Item
                      key={usuario.id}
                      page="usuarioPermissoes"
                      usuario={usuario}
                    />
                  ))
                )}
              </tbody>
            </table>
          </div>

          {onMudarPagina && totalPaginas > 1 && (
            <div className={styles.paginacao}>
              <div className={styles.paginacaoBotoes}>
                {gerarPaginas(pagina, totalPaginas).map((item, index) =>
                  item === "..." ? (
                    <span
                      key={`reticencias-${index}`}
                      className={styles.paginacaoReticencias}
                    >
                      ...
                    </span>
                  ) : (
                    <button
                      key={item}
                      type="button"
                      disabled={carregando}
                      onClick={() => onMudarPagina(item)}
                      className={`${styles.botaoNumeroPagina} ${
                        pagina === item ? styles.botaoNumeroPaginaAtivo : ""
                      }`}
                    >
                      {item}
                    </button>
                  ),
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {page === "empresas" && (
        <section className={styles.section}>
          <div className={styles.tabelaWrapper}>
            <table
              className={styles.tabelaLista}
              style={{ tableLayout: "fixed" }}
            >
              <thead>
                <tr>
                  <th className={styles.thAlinhadoEsquerda}>Empresa</th>
                  <th>N Projeto</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {carregandoEmpresas ? (
                  <tr>
                    <td
                      colSpan={3}
                      style={{ textAlign: "center", padding: "1rem" }}
                    >
                      Carregando empresas...
                    </td>
                  </tr>
                ) : empresas.length === 0 ? (
                  <tr>
                    <td
                      colSpan={3}
                      style={{ textAlign: "center", padding: "1rem" }}
                    >
                      Nenhuma empresa encontrada.
                    </td>
                  </tr>
                ) : (
                  empresas.map((empresa) => (
                    <Item
                      key={empresa.id}
                      page="empresas"
                      empresa={empresa}
                    />
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}