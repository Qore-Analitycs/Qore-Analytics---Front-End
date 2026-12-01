import Card from "../card/card";
import Item from "../item/item";
import styles from "./lista.module.css";

type ListaProps = {
  page?: string;
};

//Layout pro cards mobli
type ItemHistoricoMobile = {
  id: string;
  codigo: string;
  titulo: string;
  status: string;
  responsavel: string;
  data: string;
  tipo: string;
};

const ITENS_HISTORICO_MOBILE: ItemHistoricoMobile[] = [
{
    id: "1",
    codigo: "#01",
    titulo: "Teste Front-End Commit",
    status: "Sucesso",
    responsavel: "Raphael - DEV",
    data: "16/10/2026",
    tipo: "Web",
  },
];

export default function Lista({ page }: ListaProps) {
  return (
    <>
      {page === "listaHistorico" && (
        <section className={styles.section}>
          <table className={styles.tabelaLista}>
            <thead id={styles.thead}>
              <tr>
                <th>ID</th>
                <th>Case de Teste</th>
                <th>Tipo</th>
                <th>Responsável</th>
                <th>Data</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody id={styles.tbody}>
              {/* Linha Divisória do Cabeçalho */}
              <tr className={styles.linhaDivisoria}>
                <td colSpan={6}>
                  <div className={styles.hrDivisoria}></div>
                </td>
              </tr>

              {/* Itens com linha divisória após cada um */}
              <Item page="listaHistorico" />
              <tr className={styles.linhaDivisoria}>
                <td colSpan={6}>
                  <div className={styles.hrDivisoria}></div>
                </td>
              </tr>

              <Item page="listaHistorico" />
              <tr className={styles.linhaDivisoria}>
                <td colSpan={6}>
                  <div className={styles.hrDivisoria}></div>
                </td>
              </tr>

              <Item page="listaHistorico" />
              <tr className={styles.linhaDivisoria}>
                <td colSpan={6}>
                  <div className={styles.hrDivisoria}></div>
                </td>
              </tr>

              <Item page="listaHistorico" />
              <tr className={styles.linhaDivisoria}>
                <td colSpan={6}>
                  <div className={styles.hrDivisoria}></div>
                </td>
              </tr>

              <Item page="listaHistorico" />
              <tr className={styles.linhaDivisoria}>
                <td colSpan={6}>
                  <div className={styles.hrDivisoria}></div>
                </td>
              </tr>

              <Item page="listaHistorico" />
              <tr className={styles.linhaDivisoria}>
                <td colSpan={6}>
                  <div className={styles.hrDivisoria}></div>
                </td>
              </tr>
            </tbody>
          </table>

          {/*Versão mobile dos card*/}
          <div className={styles.listaMobile}>
            {ITENS_HISTORICO_MOBILE.map((item) => (
              <article key={item.id} className={styles.cardMobile}>
                <div className={styles.cardTopo}>
                  <div className={styles.cardIdentificacao}>
                    <span className={styles.cardCodigo}>{item.codigo}</span>
                    <h2 className={styles.cardTitulo}>{item.titulo}</h2>
                  </div>
                  <span className={styles.badgeSucesso}>{item.status}</span>
                </div>

                <hr className={styles.divisorCard} />

                <div className={styles.linhaDado}>
                  <span className={styles.rotuloDado}>Responsável</span>
                  <span className={styles.valorDado}>{item.responsavel}</span>
                </div>

                <hr className={styles.divisorCard} />

                <div className={styles.linhaDado}>
                  <span className={styles.rotuloDado}>Data</span>
                  <span className={styles.valorDado}>{item.data}</span>
                </div>

                <hr className={styles.divisorCard} />

                <div className={styles.linhaDado}>
                  <span className={styles.rotuloDado}>Tipo</span>
                  <span className={styles.valorTipo}>
                    <i
                      className="fa-solid fa-desktop"
                      aria-hidden="true"
                    ></i>
                    <span>{item.tipo}</span>
                  </span>
                </div>

                <button type="button" className={styles.btnExportarRoteiro}>
                  Exportar Roteiro
                </button>
              </article>
            ))}
          </div>
        </section>
      )}
    </>
  );
}