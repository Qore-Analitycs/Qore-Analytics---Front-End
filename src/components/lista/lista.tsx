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
  erro?: string | null;
  pagina?: number;
  totalPaginas?: number;
  onMudarPagina?: (novaPagina: number) => void;
};

function gerarPaginas(
  paginaAtual: number,
  totalPaginas: number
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

const renderLinhaEstado = (colSpan: number, mensagem: string) => (
  <tr className={styles.linhaEstado}>
    <td colSpan={colSpan} className={styles.celulaEstado}>
      {mensagem}
    </td>
  </tr>
);

export default function Lista({
  page,
  usuarios = [],
  historico,
  carregando = false,
  erro = null,
  pagina = 1,
  totalPaginas = 1,
  onMudarPagina,
}: ListaProps) {
  const { projetos = [], carregandoProjetos = false } = useProjeto({
    carregarAutomaticamente: page === "projetos",
  });
  const { empresas = [], carregando: carregandoEmpresas = false } = useEmpresa({
    carregarAutomaticamente: page === "empresas",
  });

  const usarHistoricoExterno = historico !== undefined;
  const {
    historico: historicoInterno = [],
    carregando: carregandoHistoricoInterno = false,
    erro: erroHistoricoInterno = null,
  } = useHistorico({
    carregarAutomaticamente: page === "listaHistorico" && !usarHistoricoExterno,
  });

  const listaHistoricoExibida = usarHistoricoExterno
    ? historico
    : historicoInterno;
  const isCarregandoHistorico = usarHistoricoExterno
    ? carregando
    : carregandoHistoricoInterno;
  const mensagemErroHistorico = erro ?? erroHistoricoInterno;

  if (!page) return null;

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
                {isCarregandoHistorico && listaHistoricoExibida.length === 0
                  ? renderLinhaEstado(6, "Carregando histórico de testes...")
                  : listaHistoricoExibida.length === 0
                    ? renderLinhaEstado(
                        6,
                        mensagemErroHistorico ??
                          "Nenhuma execução encontrada para os filtros aplicados."
                      )
                    : listaHistoricoExibida.map((item) => (
                        <Item
                          key={String(item.execucaoId)}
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
                {carregandoProjetos
                  ? renderLinhaEstado(4, "Carregando projetos...")
                  : projetos.length === 0
                    ? renderLinhaEstado(4, "Nenhum projeto encontrado.")
                    : projetos.map((projeto) => (
                        <Item
                          key={projeto.id}
                          page="projetos"
                          projeto={projeto}
                        />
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
                {carregando
                  ? renderLinhaEstado(4, "Carregando usuários...")
                  : usuarios.length === 0
                    ? renderLinhaEstado(4, "Nenhum usuário encontrado.")
                    : usuarios.map((usuario) => (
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
                  <th>N Projeto</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {carregandoEmpresas
                  ? renderLinhaEstado(3, "Carregando empresas...")
                  : empresas.length === 0
                    ? renderLinhaEstado(3, "Nenhuma empresa encontrada.")
                    : empresas.map((empresa) => (
                        <Item
                          key={empresa.id}
                          page="empresas"
                          empresa={empresa}
                        />
                      ))}
              </tbody>
            </>
          )}
        </table>
      </div>

      {(page === "usuarioPermissoes" || page === "listaHistorico") &&
        onMudarPagina &&
        totalPaginas > 1 && (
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
                    onClick={() => {
                      if (item !== pagina) {
                        onMudarPagina(item);
                      }
                    }}
                    className={`${styles.botaoNumeroPagina} ${
                      pagina === item ? styles.botaoNumeroPaginaAtivo : ""
                    }`}
                  >
                    {item}
                  </button>
                )
              )}
            </div>
          </div>
        )}
    </section>
  );
}
