"use client";

import styles from "./lista.module.css";
import Item from "../item/item";
import type { Usuario } from "@/@types/usuario";
import type { HistoricoExecucao } from "@/@types/historico";
import { useProjeto } from "@/hooks/useProjeto";
import { useEmpresa } from "@/hooks/useEmpresa";
import { useHistorico } from "@/hooks/useHistorico";

type ListaPageType =
  | "listaHistorico"
  | "projetos"
  | "usuarioPermissoes"
  | "empresas";

type ListaProps = {
  page?: ListaPageType | string;
  usuarios?: Usuario[];
  historico?: HistoricoExecucao[];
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
  historico,
  carregando = false,
  pagina = 1,
  totalPaginas = 1,
  onMudarPagina,
}: ListaProps) {
  const {
    projetos = [],
    carregandoProjetos = false,
    pagina: paginaProjetos,
    totalPaginas: totalPaginasProjetos,
    mudarPagina: mudarPaginaProjetos,
  } = useProjeto({
    carregarAutomaticamente: page === "projetos",
  });

  const { empresas = [], carregando: carregandoEmpresas = false } = useEmpresa({
    carregarAutomaticamente: page === "empresas",
  });

  const usarHistoricoExterno = historico !== undefined;
  const {
    historico: historicoInterno = [],
    carregando: carregandoHistoricoInterno = false,
  } = useHistorico({
    carregarAutomaticamente: page === "listaHistorico" && !usarHistoricoExterno,
  });

  const listaHistoricoExibida = usarHistoricoExterno
    ? historico
    : historicoInterno;
  const isCarregandoHistorico = usarHistoricoExterno
    ? carregando
    : carregandoHistoricoInterno;

  if (!page) return null;

  const isPaginaProjetos = page === "projetos";
  const paginaAtualExibida = isPaginaProjetos ? paginaProjetos : pagina;
  const totalPaginasExibido = isPaginaProjetos
    ? totalPaginasProjetos
    : totalPaginas;
  const carregandoAtual = isPaginaProjetos ? carregandoProjetos : carregando;
  const handleMudarPagina = isPaginaProjetos
    ? mudarPaginaProjetos
    : onMudarPagina;

  const exibirPaginacao =
    (page === "usuarioPermissoes" || page === "projetos") &&
    Boolean(handleMudarPagina) &&
    totalPaginasExibido > 1;

  return (
    <section className={styles.section}>
      <div className={styles.tabelaWrapper}>
        <table
          className={styles.tabelaLista}
          style={page === "empresas" ? { tableLayout: "fixed" } : undefined}
        >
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
                {isCarregandoHistorico ? (
                  <tr>
                    <td
                      colSpan={6}
                      style={{ textAlign: "center", padding: "1rem" }}
                    >
                      Carregando histórico...
                    </td>
                  </tr>
                ) : listaHistoricoExibida.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      style={{ textAlign: "center", padding: "1rem" }}
                    >
                      Nenhum histórico encontrado.
                    </td>
                  </tr>
                ) : (
                  listaHistoricoExibida.map((item) => (
                    <Item
                      key={item.execucaoId}
                      page="historicoTestes"
                      itemHistorico={item}
                    />
                  ))
                )}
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
            </>
          )}

          {page === "empresas" && (
            <>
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
                    <Item key={empresa.id} page="empresas" empresa={empresa} />
                  ))
                )}
              </tbody>
            </>
          )}
        </table>
      </div>

      {exibirPaginacao && handleMudarPagina && (
        <div className={styles.paginacao}>
          <div className={styles.paginacaoBotoes}>
            {gerarPaginas(paginaAtualExibida, totalPaginasExibido).map(
              (item, index) =>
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
                    disabled={carregandoAtual}
                    onClick={() => handleMudarPagina(item)}
                    className={`${styles.botaoNumeroPagina} ${
                      paginaAtualExibida === item
                        ? styles.botaoNumeroPaginaAtivo
                        : ""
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
  );
}
