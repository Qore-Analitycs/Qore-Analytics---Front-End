import styles from "./caminhoResponse.module.css";

type CaminhoResponseProps = {
  secao?: string;
  paginaAtual?: string;
};

export default function CaminhoResponse({
  secao = "Caminho",
  paginaAtual = "Caminho",
}: CaminhoResponseProps) {
  return (
    <div className={styles.container}>
      <nav className={styles.caminho} aria-label="Caminho da página">
        <span className={styles.texto}>{secao}</span>
        <span className={styles.separador} aria-hidden="true">
          &gt;&gt;
        </span>
        <span className={styles.texto}>{paginaAtual}</span>
      </nav>
      <hr className={styles.linha} />
    </div>
  );
}